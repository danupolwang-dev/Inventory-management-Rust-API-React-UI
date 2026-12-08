use axum::{
    extract::{State, Query},
    Extension,
    Json,
};
use sqlx::PgPool;
use validator::Validate;

use crate::{
    errors::app_error::AppError,
    models::{
        auth::Claims,
        stock_movement::{
            CreateStockMovement,
            StockMovement,
            StockMovementQuery,
            StockMovementHistory,
            StockMovementPagination,
            StockMovementHistoryResponse,
            StockAdjustment,
        },
    },
};

pub async fn create_stock_movement(
    State(pool): State<PgPool>,
    Extension(claims): Extension<Claims>,
    Json(payload): Json<CreateStockMovement>,
) -> Result<Json<StockMovement>, AppError> {

    // 1. ตรวจสอบประเภทการเคลื่อนไหว
    if !["IN", "OUT"].contains(&payload.movement_type.as_str()) {
        return Err(AppError::BadRequest(
            "Movement type must be IN or OUT".to_string()
        ));
    }

    // 2. ตรวจสอบจำนวน
    if payload.quantity <= 0 {
        return Err(AppError::BadRequest(
            "Quantity must be greater than zero".to_string()
        ));
    }

    // 3. แปลง User ID จาก JWT
    let user_id = claims.sub.parse::<i64>()
        .map_err(|_| AppError::BadRequest(
            "Invalid user ID".to_string()
        ))?;

    // 4. เริ่ม Database Transaction
    let mut tx = pool.begin().await
        .map_err(AppError::from_sqlx)?;

    // 5. อ่านสินค้าและล็อกแถวไว้
    let product = sqlx::query_as::<_, (i32,)>(
        "SELECT stock FROM products WHERE id = $1 FOR UPDATE"
    )
    .bind(payload.product_id)
    .fetch_optional(&mut *tx)
    .await
    .map_err(AppError::from_sqlx)?;

    let (current_stock,) = product.ok_or_else(|| {
        AppError::NotFound("Product not found".to_string())
    })?;

    // 6. คำนวณสต็อกใหม่
    let new_stock = match payload.movement_type.as_str() {
        "IN" => current_stock.checked_add(payload.quantity),

        "OUT" => current_stock.checked_sub(payload.quantity),

        _ => None,
    };

    let new_stock = new_stock.ok_or_else(|| {
        AppError::BadRequest("Invalid stock quantity".to_string())
    })?;

    if new_stock < 0 {
        return Err(AppError::BadRequest(
            "Insufficient stock".to_string()
        ));
    }

    // 7. อัปเดตสต็อกสินค้า
    sqlx::query(
        "UPDATE products SET stock = $1 WHERE id = $2"
    )
    .bind(new_stock)
    .bind(payload.product_id)
    .execute(&mut *tx)
    .await
    .map_err(AppError::from_sqlx)?;

    // 8. บันทึกประวัติ Stock Movement
    let movement = sqlx::query_as::<_, StockMovement>(
        r#"
        INSERT INTO stock_movements
            (product_id, user_id, movement_type, quantity, note)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, product_id, user_id,
                  movement_type, quantity, note, created_at
        "#
    )
    .bind(payload.product_id)
    .bind(user_id)
    .bind(&payload.movement_type)
    .bind(payload.quantity)
    .bind(&payload.note)
    .fetch_one(&mut *tx)
    .await
    .map_err(AppError::from_sqlx)?;

    // 9. ยืนยัน Transaction
    tx.commit().await
        .map_err(AppError::from_sqlx)?;

    Ok(Json(movement))
}

// ==========================================
// GET /api/stock-movements
// ดูประวัติ Stock Movement พร้อม Pagination
// ==========================================

pub async fn get_stock_movements(
    State(pool): State<PgPool>,
    Query(params): Query<StockMovementQuery>,
) -> Result<Json<StockMovementHistoryResponse>, AppError> {

    // 1. กำหนด Pagination
    let page = params.page.unwrap_or(1);
    let limit = params.limit.unwrap_or(10);

    if page < 1 || limit < 1 {
        return Err(AppError::BadRequest(
            "Page and limit must be greater than zero".to_string()
        ));
    }

    if limit > 100 {
        return Err(AppError::BadRequest(
            "Limit cannot exceed 100".to_string()
        ));
    }

    let offset = (page - 1) * limit;

    // 2. ตรวจสอบ Movement Type
    if let Some(ref movement_type) = params.movement_type {
        if !["IN", "OUT", "ADJUSTMENT"].contains(&movement_type.as_str()) {
            return Err(AppError::BadRequest(
                "Invalid movement type".to_string()
            ));
        }
    }

    // 3. นับจำนวนข้อมูลทั้งหมด
    let total = sqlx::query_scalar::<_, i64>(
        r#"
        SELECT COUNT(*)
        FROM stock_movements sm
        WHERE ($1::BIGINT IS NULL OR sm.product_id = $1)
          AND ($2::VARCHAR IS NULL OR sm.movement_type = $2)
        "#
    )
    .bind(params.product_id)
    .bind(&params.movement_type)
    .fetch_one(&pool)
    .await
    .map_err(AppError::from_sqlx)?;

    // 4. ดึงประวัติ Stock Movement
    let data = sqlx::query_as::<_, StockMovementHistory>(
        r#"
        SELECT
            sm.id,
            sm.product_id,
            p.name AS product_name,
            sm.user_id,
            u.name AS user_name,
            sm.movement_type,
            sm.quantity,
            sm.reference_type,
            sm.reference_id,
            sm.note,
            sm.created_at

        FROM stock_movements sm

        JOIN products p
            ON p.id = sm.product_id

        LEFT JOIN users u
            ON u.id = sm.user_id

        WHERE ($1::BIGINT IS NULL OR sm.product_id = $1)
          AND ($2::VARCHAR IS NULL OR sm.movement_type = $2)

        ORDER BY sm.created_at DESC, sm.id DESC

        LIMIT $3 OFFSET $4
        "#
    )
    .bind(params.product_id)
    .bind(&params.movement_type)
    .bind(limit)
    .bind(offset)
    .fetch_all(&pool)
    .await
    .map_err(AppError::from_sqlx)?;

    // 5. คำนวณจำนวนหน้า
    let total_pages = (total + limit - 1) / limit;

    // 6. ส่ง Response
    Ok(Json(StockMovementHistoryResponse {
        data,
        pagination: StockMovementPagination {
            page,
            limit,
            total,
            total_pages,
        },
    }))
}

// ==========================================
// POST /api/stock-movements/adjust
// ปรับยอด Stock ตามจำนวนสินค้าจริง
// ==========================================

pub async fn adjust_stock(
    State(pool): State<PgPool>,
    Extension(claims): Extension<Claims>,
    Json(payload): Json<StockAdjustment>,
) -> Result<Json<StockMovement>, AppError> {

    // 1. ตรวจสอบข้อมูล
    payload.validate().map_err(|error| {
        AppError::BadRequest(error.to_string())
    })?;

    // 2. แปลง User ID จาก JWT
    let user_id = claims.sub.parse::<i64>()
        .map_err(|_| AppError::BadRequest(
            "Invalid user ID".to_string()
        ))?;

    // 3. เริ่ม Transaction
    let mut tx = pool.begin()
        .await
        .map_err(AppError::from_sqlx)?;

    // 4. อ่าน Stock ปัจจุบันและล็อกแถว
    let current_stock = sqlx::query_scalar::<_, i32>(
        "SELECT stock
         FROM products
         WHERE id = $1
         FOR UPDATE"
    )
    .bind(payload.product_id)
    .fetch_optional(&mut *tx)
    .await
    .map_err(AppError::from_sqlx)?;

    let current_stock = current_stock.ok_or_else(|| {
        AppError::NotFound("Product not found".to_string())
    })?;

    // 5. คำนวณผลต่าง
    let adjustment_quantity = payload.actual_stock
        .checked_sub(current_stock)
        .ok_or_else(|| {
            AppError::BadRequest(
                "Invalid stock quantity".to_string()
            )
        })?;

    // 6. ตรวจสอบว่ามีการเปลี่ยนแปลงจริง
    if adjustment_quantity == 0 {
        return Err(AppError::BadRequest(
            "Stock is already correct".to_string()
        ));
    }

    // 7. อัปเดต Stock
    sqlx::query(
        "UPDATE products
         SET stock = $1
         WHERE id = $2"
    )
    .bind(payload.actual_stock)
    .bind(payload.product_id)
    .execute(&mut *tx)
    .await
    .map_err(AppError::from_sqlx)?;

    // 8. บันทึกประวัติ Adjustment
    let movement = sqlx::query_as::<_, StockMovement>(
        r#"
        INSERT INTO stock_movements
            (product_id, user_id, movement_type, quantity, note)
        VALUES ($1, $2, 'ADJUSTMENT', $3, $4)
        RETURNING
            id, product_id, user_id,
            movement_type, quantity, note, created_at
        "#
    )
    .bind(payload.product_id)
    .bind(user_id)
    .bind(adjustment_quantity)
    .bind(&payload.note)
    .fetch_one(&mut *tx)
    .await
    .map_err(AppError::from_sqlx)?;

    // 9. Commit Transaction
    tx.commit()
        .await
        .map_err(AppError::from_sqlx)?;

    Ok(Json(movement))
}