use axum::{
    extract::{Query, State},
    Json,
};
use sqlx::PgPool;

use crate::{
    errors::app_error::AppError,
    models::inventory::{
        LowStockItem,
        LowStockQuery,
        LowStockResponse,
    },
};

use crate::models::inventory::{
    CategoryValuation,
    InventoryValuationQuery,
    InventoryValuationResponse,
    InventoryValuationSummary,
    ProductValuation,
};

use axum::extract::Path;
use axum::Extension;

use crate::models::auth::Claims;

use crate::models::inventory::{
    InventoryCountRequest,
    InventoryCountResponse,
};

pub async fn get_low_stock_products(
    State(pool): State<PgPool>,
    Query(params): Query<LowStockQuery>,
) -> Result<Json<LowStockResponse>, AppError> {

    // 1. ตรวจสอบระดับการแจ้งเตือน
    let level = params.level
        .unwrap_or_else(|| "ALL".to_string())
        .to_uppercase();

    if !["ALL", "OUT_OF_STOCK", "CRITICAL", "LOW_STOCK"]
        .contains(&level.as_str())
    {
        return Err(AppError::BadRequest(
            "Invalid alert level".to_string(),
        ));
    }

    // 2. ตรวจสอบ Pagination
    let page = params.page.unwrap_or(1);
    let limit = params.limit.unwrap_or(10);

    if page < 1 || limit < 1 || limit > 100 {
        return Err(AppError::BadRequest(
            "Page must be >= 1 and limit must be between 1 and 100"
                .to_string(),
        ));
    }

    let offset = (page - 1) * limit;

    // 3. นับจำนวนสินค้าตามระดับที่เลือก
    let total = sqlx::query_scalar::<_, i64>(
        "SELECT COUNT(*)::BIGINT
         FROM products
         WHERE stock <= 10
         AND (
             $1 = 'ALL'
             OR CASE
                 WHEN stock = 0 THEN 'OUT_OF_STOCK'
                 WHEN stock BETWEEN 1 AND 5 THEN 'CRITICAL'
                 WHEN stock BETWEEN 6 AND 10 THEN 'LOW_STOCK'
             END = $1
         )",
    )
    .bind(&level)
    .fetch_one(&pool)
    .await?;

    // 4. ดึงรายการสินค้าที่ต้องแจ้งเตือน
    let data = sqlx::query_as::<_, LowStockItem>(
        "SELECT
            id AS product_id,
            name AS product_name,
            stock,

            CASE
                WHEN stock = 0 THEN 'OUT_OF_STOCK'
                WHEN stock BETWEEN 1 AND 5 THEN 'CRITICAL'
                WHEN stock BETWEEN 6 AND 10 THEN 'LOW_STOCK'
            END AS alert_level

         FROM products

         WHERE stock <= 10
         AND (
             $1 = 'ALL'
             OR CASE
                 WHEN stock = 0 THEN 'OUT_OF_STOCK'
                 WHEN stock BETWEEN 1 AND 5 THEN 'CRITICAL'
                 WHEN stock BETWEEN 6 AND 10 THEN 'LOW_STOCK'
             END = $1
         )

         ORDER BY
            stock ASC,
            name ASC

         LIMIT $2 OFFSET $3",
    )
    .bind(&level)
    .bind(limit)
    .bind(offset)
    .fetch_all(&pool)
    .await?;

    // 5. นับจำนวนสินค้าแยกตามระดับ
    let (out_of_stock, critical, low_stock) =
        sqlx::query_as::<_, (i64, i64, i64)>(
            "SELECT
                COUNT(*) FILTER (WHERE stock = 0)::BIGINT,
                COUNT(*) FILTER (WHERE stock BETWEEN 1 AND 5)::BIGINT,
                COUNT(*) FILTER (WHERE stock BETWEEN 6 AND 10)::BIGINT
             FROM products
             WHERE stock <= 10",
        )
        .fetch_one(&pool)
        .await?;

    let total_pages = (total + limit - 1) / limit;

    Ok(Json(LowStockResponse {
        page,
        limit,
        total,
        total_pages,
        out_of_stock,
        critical,
        low_stock,
        data,
    }))
}

pub async fn get_inventory_valuation(
    State(pool): State<PgPool>,
    Query(params): Query<InventoryValuationQuery>,
) -> Result<Json<InventoryValuationResponse>, AppError> {
    let page = params.page.unwrap_or(1);
    let limit = params.limit.unwrap_or(10);

    if page < 1 || limit < 1 || limit > 100 {
        return Err(AppError::BadRequest(
            "Page must be >= 1 and limit must be between 1 and 100".to_string(),
        ));
    }

    let offset = (page - 1)
        .checked_mul(limit)
        .ok_or_else(|| {
            AppError::BadRequest("Page number is too large".to_string())
        })?;

    // 1. คำนวณมูลค่าสินค้ารวมทั้งหมด
    let summary = sqlx::query_as::<_, InventoryValuationSummary>(
        r#"
        SELECT
            COUNT(*)::BIGINT AS total_products,
            COALESCE(SUM(stock), 0)::BIGINT AS total_units,
            COALESCE(SUM(stock * price), 0)::TEXT AS total_inventory_value
        FROM products
        "#
    )
    .fetch_one(&pool)
    .await?;

    // 2. คำนวณมูลค่าแยกตามหมวดหมู่
    let categories = sqlx::query_as::<_, CategoryValuation>(
        r#"
        SELECT
            c.id AS category_id,
            COALESCE(c.name, 'Uncategorized') AS category_name,
            COUNT(p.id)::BIGINT AS product_count,
            COALESCE(SUM(p.stock), 0)::BIGINT AS total_units,
            COALESCE(SUM(p.stock * p.price), 0)::TEXT AS inventory_value
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        GROUP BY c.id, c.name
        ORDER BY SUM(p.stock * p.price) DESC NULLS LAST
        "#
    )
    .fetch_all(&pool)
    .await?;

    // 3. นับจำนวนสินค้าทั้งหมดสำหรับ Pagination
    let total = summary.total_products;

    // 4. ดึงมูลค่าของสินค้าแต่ละรายการ
    let products = sqlx::query_as::<_, ProductValuation>(
        r#"
        SELECT
            p.id AS product_id,
            p.name AS product_name,
            COALESCE(c.name, 'Uncategorized') AS category_name,
            p.stock,
            p.price::TEXT AS unit_price,
            (p.stock * p.price)::TEXT AS inventory_value
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        ORDER BY p.stock * p.price DESC, p.id ASC
        LIMIT $1 OFFSET $2
        "#
    )
    .bind(limit)
    .bind(offset)
    .fetch_all(&pool)
    .await?;

    let total_pages = (total + limit - 1) / limit;

    Ok(Json(InventoryValuationResponse {
        summary,
        categories,
        page,
        limit,
        total,
        total_pages,
        products,
    }))
}

pub async fn reconcile_inventory(
    Path(product_id): Path<i64>,
    State(pool): State<PgPool>,
    Extension(claims): Extension<Claims>,
    Json(payload): Json<InventoryCountRequest>,
) -> Result<Json<InventoryCountResponse>, AppError> {

    // Validate input
    if payload.actual_stock < 0 {
        return Err(AppError::BadRequest(
            "Actual stock cannot be negative".to_string()
        ));
    }

    if payload.note.trim().is_empty() {
        return Err(AppError::BadRequest(
            "Adjustment note is required".to_string()
        ));
    }

    let user_id = claims.sub.parse::<i64>()
        .map_err(|_| AppError::BadRequest(
            "Invalid user ID".to_string()
        ))?;

    // Start transaction
    let mut tx = pool.begin().await?;

    // Lock product row
    let product = sqlx::query_as::<_, (String, i32)>(
        r#"
        SELECT name, stock
        FROM products
        WHERE id = $1
        FOR UPDATE
        "#
    )
    .bind(product_id)
    .fetch_optional(&mut *tx)
    .await?;

    let (product_name, previous_stock) = match product {
        Some(product) => product,
        None => {
            return Err(AppError::NotFound(
                "Product not found".to_string()
            ));
        }
    };

    // Calculate difference
    let difference = payload.actual_stock - previous_stock;

    // Update product stock
    sqlx::query(
        "UPDATE products SET stock = $1 WHERE id = $2"
    )
    .bind(payload.actual_stock)
    .bind(product_id)
    .execute(&mut *tx)
    .await?;

    // Save stock movement only when stock changes
    if difference != 0 {
        sqlx::query(
            r#"
            INSERT INTO stock_movements (
                product_id,
                user_id,
                movement_type,
                quantity,
                note,
                reference_type
            )
            VALUES ($1, $2, 'ADJUSTMENT', $3, $4, 'INVENTORY_RECONCILIATION')
            "#
        )
        .bind(product_id)
        .bind(user_id)
        .bind(difference)
        .bind(payload.note.trim())
        .execute(&mut *tx)
        .await?;
    }

    // Commit transaction
    tx.commit().await?;

    Ok(Json(InventoryCountResponse {
        product_id,
        product_name,
        previous_stock,
        actual_stock: payload.actual_stock,
        difference,
        message: if difference == 0 {
            "Stock is already correct".to_string()
        } else {
            "Inventory reconciled successfully".to_string()
        },
    }))
}