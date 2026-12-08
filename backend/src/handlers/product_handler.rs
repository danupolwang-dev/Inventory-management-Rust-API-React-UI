use axum::{
    extract::{Path, Query, State},
    http::StatusCode,
    Extension,
    Json,
};
use serde::{Deserialize, Serialize};
use sqlx::PgPool;
use validator::Validate;

use crate::{
    errors::app_error::AppError,
    models::{
        auth::Claims,
        product::{CreateProduct, Product, UpdateProduct},
    },
};

// ==========================================
// DTOs / Request & Response Structs
// ==========================================

#[derive(Debug, Serialize, sqlx::FromRow)]
pub struct ProductWithCategory {
    pub id: i64,
    pub name: String,
    pub description: Option<String>,
    pub price: String,
    pub stock: i32,
    pub category_id: Option<i64>,
    pub category_name: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct ProductQuery {
    // หมายเลขหน้า เริ่มต้นที่ 1
    pub page: Option<i64>,

    // จำนวนรายการต่อหน้า
    pub limit: Option<i64>,

    // คำค้นหา
    pub search: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct ProductListResponse {
    pub data: Vec<Product>,
    pub page: i64,
    pub limit: i64,
    pub total: i64,
    pub total_pages: i64,
}

#[derive(Debug, Deserialize)]
pub struct SellProduct {
    pub quantity: i32,
}

// ==========================================
// Handlers
// ==========================================

// GET /api/products
// อ่านสินค้าทั้งหมด (รองรับ Pagination & Search)
pub async fn get_products(
    State(pool): State<PgPool>,
    Query(params): Query<ProductQuery>,
) -> Result<Json<ProductListResponse>, AppError> {
    // กำหนดค่าเริ่มต้น
    let page = params.page.unwrap_or(1).max(1);

    // จำกัดจำนวนรายการสูงสุดไม่เกิน 100
    let limit = params.limit.unwrap_or(10).clamp(1, 100);

    // คำนวณจำนวนแถวที่ต้องข้าม
    let offset = (page - 1) * limit;

    // เตรียมคำค้นหา
    let search = params.search
        .filter(|value| !value.trim().is_empty());

    // นับจำนวนสินค้าที่ตรงกับคำค้นหา
    let total = sqlx::query_scalar::<_, i64>(
        "SELECT COUNT(*)
         FROM products
         WHERE ($1::TEXT IS NULL
                OR name ILIKE '%' || $1 || '%')"
    )
    .bind(&search)
    .fetch_one(&pool)
    .await
    .map_err(AppError::from_sqlx)?;

    // ดึงสินค้าเฉพาะหน้าที่ต้องการ
    let products = sqlx::query_as::<_, Product>(
    "SELECT
        id,
        name,
        description,
        price::TEXT AS price,
        stock,
        category_id
     FROM products
     WHERE ($1::TEXT IS NULL
            OR name ILIKE '%' || $1 || '%')
     ORDER BY id
     LIMIT $2 OFFSET $3"
    )
    .bind(&search)
    .bind(limit)
    .bind(offset)
    .fetch_all(&pool)
    .await
    .map_err(AppError::from_sqlx)?;

    // คำนวณจำนวนหน้าทั้งหมด
    let total_pages = (total + limit - 1) / limit;

    // สร้าง Response
    let response = ProductListResponse {
        data: products,
        page,
        limit,
        total,
        total_pages,
    };

    Ok(Json(response))
}

// GET /api/products/{id}
// อ่านสินค้าตาม ID
pub async fn get_product_by_id(
    Path(id): Path<i64>,
    State(pool): State<PgPool>,
) -> Result<Json<Product>, AppError> {
    let product = sqlx::query_as::<_, Product>(
    "SELECT
        id,
        name,
        description,
        price::TEXT AS price,
        stock,
        category_id
     FROM products
     WHERE id = $1"
)
.bind(id)
.fetch_optional(&pool)
.await
.map_err(AppError::from_sqlx)?;

    let product = product.ok_or_else(|| {
        AppError::NotFound(
            format!("Product ID {} not found", id)
        )
    })?;

    Ok(Json(product))
}

// POST /api/products
// เพิ่มสินค้าใหม่
pub async fn create_product(
    State(pool): State<PgPool>,
    Json(payload): Json<CreateProduct>,
) -> Result<(StatusCode, Json<Product>), AppError> {
    // ตรวจสอบข้อมูลก่อนบันทึก
    payload.validate().map_err(|error| {
        AppError::BadRequest(error.to_string())
    })?;

    let product = sqlx::query_as::<_, Product>(
    "INSERT INTO products
        (name, description, price, stock, category_id)
     VALUES ($1, $2, $3::NUMERIC, $4, $5)
     RETURNING
        id, name, description, price::TEXT AS price,
        stock, category_id"
)
.bind(payload.name.trim())
.bind(payload.description)
.bind(&payload.price)
.bind(payload.stock)
.bind(payload.category_id)
.fetch_one(&pool)
.await
.map_err(AppError::from_sqlx)?;

    Ok((StatusCode::CREATED, Json(product)))
}

// PUT /api/products/{id}
// แก้ไขข้อมูลสินค้า
pub async fn update_product(
    Path(id): Path<i64>,
    State(pool): State<PgPool>,
    Json(payload): Json<UpdateProduct>,
) -> Result<Json<Product>, AppError> {
    payload.validate().map_err(|error| {
        AppError::BadRequest(error.to_string())
    })?;

    let product = sqlx::query_as::<_, Product>(
        "UPDATE products
         SET name = $1,
             description = $2,
             price = $3::NUMERIC,
             category_id = $4
         WHERE id = $5
         RETURNING
            id, name, description, price::TEXT AS price,
            stock, category_id"
    )
    .bind(payload.name.trim())
    .bind(payload.description)
    .bind(&payload.price)
    .bind(payload.category_id)
    .bind(id)
    .fetch_optional(&pool)
    .await
    .map_err(AppError::from_sqlx)?;

    let product = product.ok_or_else(|| {
        AppError::NotFound(
            format!("Product ID {} not found", id)
        )
    })?;

    Ok(Json(product))
}

// DELETE /api/products/{id}
// ลบสินค้า
pub async fn delete_product(
    Path(id): Path<i64>,
    State(pool): State<PgPool>,
) -> Result<StatusCode, AppError> {
    let result = sqlx::query(
        "DELETE FROM products WHERE id = $1"
    )
    .bind(id)
    .execute(&pool)
    .await
    .map_err(AppError::from_sqlx)?;

    if result.rows_affected() == 0 {
        return Err(AppError::NotFound(
            format!("Product ID {} not found", id)
        ));
    }

    Ok(StatusCode::NO_CONTENT)
}

// POST /api/products/{id}/sell
// ขายสินค้า (ตัด Stock และบันทึกประวัติการขายด้วย Database Transaction)
pub async fn sell_product(
    State(pool): State<PgPool>,
    Path(id): Path<i64>,
    Extension(claims): Extension<Claims>,
    Json(payload): Json<SellProduct>,
) -> Result<Json<serde_json::Value>, AppError> {

    // แปลง User ID จาก JWT เป็น i64
    let user_id = claims.sub.parse::<i64>()
        .map_err(|_| AppError::BadRequest(
            "Invalid user ID in token".to_string()
        ))?;

    if payload.quantity <= 0 {
        return Err(AppError::BadRequest(
            "Quantity must be greater than 0".to_string()
        ));
    }

    // 1. เริ่ม Transaction
    let mut tx = pool.begin()
        .await
        .map_err(AppError::from_sqlx)?;

    // 2. อ่านสินค้าและล็อกแถวไว้ระหว่าง Transaction (FOR UPDATE)
    let product = sqlx::query_as::<_, (String, i32, String)>(
        "SELECT name, stock, price::TEXT
         FROM products
         WHERE id = $1
         FOR UPDATE"
    )
    .bind(id)
    .fetch_optional(&mut *tx)
    .await
    .map_err(AppError::from_sqlx)?;

    let (name, stock, price) = match product {
        Some(product) => product,
        None => {
            return Err(AppError::NotFound(
                "Product not found".to_string()
            ));
        }
    };

    // 3. ตรวจสอบ Stock
    if stock < payload.quantity {
        return Err(AppError::BadRequest(
            "Insufficient stock".to_string()
        ));
    }

    // 4. คำนวณราคาสินค้าทั้งหมด
    let total_price = price.parse::<f64>()
        .map_err(|e| AppError::InternalServerError(e.to_string()))?
        * payload.quantity as f64;

    // 5. ลด Stock
    sqlx::query(
        "UPDATE products
         SET stock = stock - $1
         WHERE id = $2"
    )
    .bind(payload.quantity)
    .bind(id)
    .execute(&mut *tx)
    .await
    .map_err(AppError::from_sqlx)?;

    // 6. บันทึกประวัติการขาย
    sqlx::query(
        "INSERT INTO sales (product_id, quantity, total_price)
         VALUES ($1, $2, $3)"
    )
    .bind(id)
    .bind(payload.quantity)
    .bind(total_price)
    .execute(&mut *tx)
    .await
    .map_err(AppError::from_sqlx)?;

    // 6.1 บันทึก Stock Movement ประเภท OUT
    sqlx::query(
        "INSERT INTO stock_movements
            (product_id, user_id, movement_type, quantity, reference_type, note)
         VALUES ($1, $2, 'OUT', $3, 'SALE', $4)"
    )
    .bind(id)
    .bind(user_id)
    .bind(payload.quantity)
    .bind("ขายสินค้า")
    .execute(&mut *tx)
    .await
    .map_err(AppError::from_sqlx)?;

    // 7. ยืนยัน Transaction
    tx.commit()
        .await
        .map_err(AppError::from_sqlx)?;

    Ok(Json(serde_json::json!({
        "message": "Sale completed successfully",
        "product": name,
        "quantity": payload.quantity,
        "remaining_stock": stock - payload.quantity,
        "total_price": total_price
    })))
}

// GET /api/products-with-category
pub async fn get_products_with_category(
    State(pool): State<PgPool>,
) -> Result<Json<Vec<ProductWithCategory>>, AppError> {

    let products = sqlx::query_as::<_, ProductWithCategory>(
        "SELECT
            p.id,
            p.name,
            p.description,
            p.price::TEXT AS price,
            p.stock,
            p.category_id,
            c.name AS category_name
         FROM products p
         LEFT JOIN categories c
         ON p.category_id = c.id
         ORDER BY p.id"
    )
    .fetch_all(&pool)
    .await
    .map_err(AppError::from_sqlx)?;

    Ok(Json(products))
}