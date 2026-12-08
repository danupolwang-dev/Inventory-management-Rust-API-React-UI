use axum::{
    extract::{Path, Query, State},
    http::StatusCode,
    Json,
};

use sqlx::PgPool;

use crate::errors::app_error::AppError;
use crate::models::supplier::{
    Supplier,
    CreateSupplier,
    UpdateSupplier,
    SupplierPerformance,
    SupplierRankingItem,
    SupplierRankingQuery,
    SupplierRankingResponse,
};

use validator::Validate;

// GET /api/suppliers
pub async fn get_suppliers(
    State(pool): State<PgPool>,
) -> Result<Json<Vec<Supplier>>, AppError> {

    let suppliers = sqlx::query_as::<_, Supplier>(
        "SELECT id, name, phone, email, address
         FROM suppliers
         ORDER BY id"
    )
    .fetch_all(&pool)
    .await
    .map_err(AppError::from_sqlx)?;

    Ok(Json(suppliers))
}

// GET /api/suppliers/{id}
pub async fn get_supplier_by_id(
    State(pool): State<PgPool>,
    Path(id): Path<i64>,
) -> Result<Json<Supplier>, AppError> {

    let supplier = sqlx::query_as::<_, Supplier>(
        "SELECT id, name, phone, email, address
         FROM suppliers
         WHERE id = $1"
    )
    .bind(id)
    .fetch_optional(&pool)
    .await
    .map_err(AppError::from_sqlx)?;

    let supplier = supplier.ok_or_else(|| {
        AppError::NotFound("Supplier not found".to_string())
    })?;

    Ok(Json(supplier))
}

// POST /api/suppliers
pub async fn create_supplier(
    State(pool): State<PgPool>,
    Json(payload): Json<CreateSupplier>,
) -> Result<(StatusCode, Json<Supplier>), AppError> {

    payload.validate().map_err(|e| {
    AppError::BadRequest(e.to_string())
    })?;

    if payload.name.trim().is_empty() {
        return Err(AppError::BadRequest(
            "Supplier name is required".to_string()
        ));
    }

    let supplier = sqlx::query_as::<_, Supplier>(
        "INSERT INTO suppliers (name, phone, email, address)
         VALUES ($1, $2, $3, $4)
         RETURNING id, name, phone, email, address"
    )
    .bind(payload.name.trim())
    .bind(payload.phone)
    .bind(payload.email)
    .bind(payload.address)
    .fetch_one(&pool)
    .await
    .map_err(AppError::from_sqlx)?;

    Ok((StatusCode::CREATED, Json(supplier)))
}

// PUT /api/suppliers/{id}
pub async fn update_supplier(
    State(pool): State<PgPool>,
    Path(id): Path<i64>,
    Json(payload): Json<UpdateSupplier>,
) -> Result<Json<Supplier>, AppError> {

    payload.validate().map_err(|e| {
    AppError::BadRequest(e.to_string())
    })?;

    if payload.name.trim().is_empty() {
        return Err(AppError::BadRequest(
            "Supplier name is required".to_string()
        ));
    }

    let supplier = sqlx::query_as::<_, Supplier>(
        "UPDATE suppliers
         SET name = $1,
             phone = $2,
             email = $3,
             address = $4
         WHERE id = $5
         RETURNING id, name, phone, email, address"
    )
    .bind(payload.name.trim())
    .bind(payload.phone)
    .bind(payload.email)
    .bind(payload.address)
    .bind(id)
    .fetch_optional(&pool)
    .await
    .map_err(AppError::from_sqlx)?;

    let supplier = supplier.ok_or_else(|| {
        AppError::NotFound("Supplier not found".to_string())
    })?;

    Ok(Json(supplier))
}

// DELETE /api/suppliers/{id}
pub async fn delete_supplier(
    State(pool): State<PgPool>,
    Path(id): Path<i64>,
) -> Result<StatusCode, AppError> {

    let result = sqlx::query(
        "DELETE FROM suppliers
         WHERE id = $1"
    )
    .bind(id)
    .execute(&pool)
    .await
    .map_err(AppError::from_sqlx)?;

    if result.rows_affected() == 0 {
        return Err(AppError::NotFound(
            "Supplier not found".to_string()
        ));
    }

    Ok(StatusCode::NO_CONTENT)
}

pub async fn get_supplier_performance(
    State(pool): State<PgPool>,
    Path(id): Path<i64>,
) -> Result<Json<serde_json::Value>, AppError> {
    if id <= 0 {
        return Err(AppError::BadRequest(
            "Invalid supplier ID".to_string(),
        ));
    }

    let performance = sqlx::query_as::<_, SupplierPerformance>(
        "SELECT
            s.id AS supplier_id,
            s.name AS supplier_name,

            (
                SELECT COUNT(*)
                FROM purchase_orders po
                WHERE po.supplier_id = s.id
            )::BIGINT AS total_purchase_orders,

            (
                SELECT COUNT(*)
                FROM purchase_orders po
                WHERE po.supplier_id = s.id
                AND po.status = 'RECEIVED'
            )::BIGINT AS completed_purchase_orders,

            (
                SELECT COUNT(*)
                FROM purchase_orders po
                WHERE po.supplier_id = s.id
                AND po.status IN ('PENDING', 'PARTIAL')
            )::BIGINT AS open_purchase_orders,

            (
                SELECT COUNT(*)
                FROM purchase_orders po
                WHERE po.supplier_id = s.id
                AND po.status = 'CANCELLED'
            )::BIGINT AS cancelled_purchase_orders,

            COALESCE((
                SELECT SUM(poi.quantity * poi.unit_cost)
                FROM purchase_orders po
                JOIN purchase_order_items poi
                    ON poi.purchase_order_id = po.id
                WHERE po.supplier_id = s.id
                AND po.status <> 'CANCELLED'
            ), 0)::TEXT AS total_order_value,

            COALESCE((
                SELECT SUM(poi.quantity)
                FROM purchase_orders po
                JOIN purchase_order_items poi
                    ON poi.purchase_order_id = po.id
                WHERE po.supplier_id = s.id
                AND po.status <> 'CANCELLED'
            ), 0)::BIGINT AS ordered_quantity,

            COALESCE((
                SELECT SUM(pri.quantity)
                FROM purchase_order_receipt_items pri
                JOIN purchase_order_receipts pr
                    ON pr.id = pri.receipt_id
                JOIN purchase_orders po
                    ON po.id = pr.purchase_order_id
                WHERE po.supplier_id = s.id
                AND po.status <> 'CANCELLED'
            ), 0)::BIGINT AS received_quantity

        FROM suppliers s
        WHERE s.id = $1",
    )
    .bind(id)
    .fetch_optional(&pool)
    .await
    .map_err(AppError::from_sqlx)?
    .ok_or_else(|| {
        AppError::NotFound("Supplier not found".to_string())
    })?;

    // คำนวณเปอร์เซ็นต์การรับสินค้า
    let receiving_rate = if performance.ordered_quantity > 0 {
        (performance.received_quantity as f64
            / performance.ordered_quantity as f64)
            * 100.0
    } else {
        0.0
    };

    Ok(Json(serde_json::json!({
        "supplier_id": performance.supplier_id,
        "supplier_name": performance.supplier_name,
        "total_purchase_orders": performance.total_purchase_orders,
        "completed_purchase_orders": performance.completed_purchase_orders,
        "open_purchase_orders": performance.open_purchase_orders,
        "cancelled_purchase_orders": performance.cancelled_purchase_orders,
        "total_order_value": performance.total_order_value,
        "ordered_quantity": performance.ordered_quantity,
        "received_quantity": performance.received_quantity,
        "receiving_rate": (receiving_rate * 100.0).round() / 100.0
    })))
}

pub async fn get_supplier_ranking(
    State(pool): State<PgPool>,
    Query(params): Query<SupplierRankingQuery>,
) -> Result<Json<SupplierRankingResponse>, AppError> {
    let sort = params
        .sort
        .unwrap_or_else(|| "purchase_value".to_string());

    if ![
        "purchase_orders",
        "purchase_value",
        "receiving_rate",
    ]
    .contains(&sort.as_str())
    {
        return Err(AppError::BadRequest(
            "Invalid ranking sort".to_string(),
        ));
    }

    let page = params.page.unwrap_or(1);
    let limit = params.limit.unwrap_or(10);

    if page < 1 || limit < 1 || limit > 100 {
        return Err(AppError::BadRequest(
            "Invalid pagination parameters".to_string(),
        ));
    }

    let offset = (page - 1) * limit;

    let total = sqlx::query_scalar::<_, i64>(
        "SELECT COUNT(*) FROM suppliers",
    )
    .fetch_one(&pool)
    .await
    .map_err(AppError::from_sqlx)?;

    let rows = sqlx::query_as::<
        _,
        (i64, String, i64, String, i64, i64),
    >(
        "WITH supplier_orders AS (
            SELECT
                s.id AS supplier_id,
                s.name AS supplier_name,
                COUNT(po.id)::BIGINT AS total_purchase_orders
            FROM suppliers s
            LEFT JOIN purchase_orders po
                ON po.supplier_id = s.id
            GROUP BY s.id, s.name
        ),

        supplier_values AS (
            SELECT
                po.supplier_id,
                COALESCE(
                    SUM(poi.quantity * poi.unit_cost),
                    0
                )::TEXT AS total_purchase_value,
                COALESCE(
                    SUM(poi.quantity),
                    0
                )::BIGINT AS ordered_quantity
            FROM purchase_orders po
            JOIN purchase_order_items poi
                ON poi.purchase_order_id = po.id
            WHERE po.status <> 'CANCELLED'
            GROUP BY po.supplier_id
        ),

        supplier_received AS (
            SELECT
                po.supplier_id,
                SUM(pri.quantity)::BIGINT AS received_quantity
            FROM purchase_orders po
            JOIN purchase_order_receipts pr
                ON pr.purchase_order_id = po.id
            JOIN purchase_order_receipt_items pri
                ON pri.receipt_id = pr.id
            WHERE po.status <> 'CANCELLED'
            GROUP BY po.supplier_id
        )

        SELECT
            so.supplier_id,
            so.supplier_name,
            so.total_purchase_orders,

            COALESCE(
                sv.total_purchase_value,
                '0'
            ) AS total_purchase_value,

            COALESCE(
                sv.ordered_quantity,
                0
            )::BIGINT AS ordered_quantity,

            COALESCE(
                sr.received_quantity,
                0
            )::BIGINT AS received_quantity

        FROM supplier_orders so
        LEFT JOIN supplier_values sv
            ON sv.supplier_id = so.supplier_id
        LEFT JOIN supplier_received sr
            ON sr.supplier_id = so.supplier_id

        ORDER BY so.supplier_id",
    )
    .fetch_all(&pool)
    .await
    .map_err(AppError::from_sqlx)?;


    let mut ranking: Vec<SupplierRankingItem> = rows
        .into_iter()
        .map(|row| {
            let rate = if row.4 > 0 {
                row.5 as f64 / row.4 as f64 * 100.0
            } else {
                0.0
            };

            SupplierRankingItem {
                rank: 0,
                supplier_id: row.0,
                supplier_name: row.1,
                total_purchase_orders: row.2,
                total_purchase_value: row.3,
                ordered_quantity: row.4,
                received_quantity: row.5,
                receiving_rate: (rate * 100.0).round() / 100.0,
            }
        })
        .collect();

    match sort.as_str() {
        "purchase_orders" => {
            ranking.sort_by(|a, b| {
                b.total_purchase_orders
                    .cmp(&a.total_purchase_orders)
                    .then_with(|| a.supplier_id.cmp(&b.supplier_id))
            });
        }

        "purchase_value" => {
            ranking.sort_by(|a, b| {
                let a_value = a.total_purchase_value
                    .parse::<f64>()
                    .unwrap_or(0.0);

                let b_value = b.total_purchase_value
                    .parse::<f64>()
                    .unwrap_or(0.0);

                b_value
                    .total_cmp(&a_value)
                    .then_with(|| a.supplier_id.cmp(&b.supplier_id))
            });
        }

        "receiving_rate" => {
            ranking.sort_by(|a, b| {
                b.receiving_rate
                    .total_cmp(&a.receiving_rate)
                    .then_with(|| a.supplier_id.cmp(&b.supplier_id))
            });
        }

        _ => {}
    }

    for (index, item) in ranking.iter_mut().enumerate() {
        item.rank = index as i64 + 1;
    }

    let data = ranking
        .into_iter()
        .skip(offset as usize)
        .take(limit as usize)
        .collect();

    let total_pages = (total + limit - 1) / limit;

    Ok(Json(SupplierRankingResponse {
        sort,
        page,
        limit,
        total,
        total_pages,
        data,
    }))
}