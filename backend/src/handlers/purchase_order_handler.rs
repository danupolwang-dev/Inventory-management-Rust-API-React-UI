use axum::{
    extract::{Path, Query, State},
    Extension,
    Json,
};
use sqlx::PgPool;
use validator::Validate;

use crate::{
    errors::app_error::AppError,
    models::{
        auth::Claims,
        purchase_order::{
            CancelPurchaseOrder,
            CancelPurchaseOrderResponse,
            CreatePurchaseOrder,
            PurchaseOrder,
            PurchaseOrderDetail,
            PurchaseOrderDetailItem,
            PurchaseOrderFullDetail,
            PurchaseOrderHeader,
            PurchaseOrderItem,
            PurchaseOrderListItem,
            PurchaseOrderListResponse,
            PurchaseOrderPagination,
            PurchaseOrderQuery,
            PurchaseOrderReceiptHistory,
            PurchaseOrderReceiptHistoryItem,
            PurchaseOrderReceiptHistoryResponse,
            PurchaseOrderRemainingItem,
            PurchaseOrderSummaryHeader,
            PurchaseOrderSummaryResponse,
            ReceivePurchaseOrder,
        },
    },
};

pub async fn create_purchase_order(
    State(pool): State<PgPool>,
    Extension(claims): Extension<Claims>,
    Json(payload): Json<CreatePurchaseOrder>,
) -> Result<Json<PurchaseOrderDetail>, AppError> {

    // ตรวจสอบข้อมูลใบสั่งซื้อ
    payload
        .validate()
        .map_err(|e| AppError::BadRequest(e.to_string()))?;

    // ตรวจสอบข้อมูลสินค้าแต่ละรายการ
    for item in &payload.items {
        item.validate()
            .map_err(|e| AppError::BadRequest(e.to_string()))?;
    }

    // แปลง User ID จาก JWT
    let user_id = claims
        .sub
        .parse::<i64>()
        .map_err(|_| AppError::BadRequest("Invalid user ID".to_string()))?;

    // เริ่ม Transaction
    let mut tx = pool
        .begin()
        .await
        .map_err(AppError::from_sqlx)?;

    // ตรวจสอบว่า Supplier มีอยู่จริง
    let supplier_exists = sqlx::query_scalar::<_, bool>(
        "SELECT EXISTS(SELECT 1 FROM suppliers WHERE id = $1)"
    )
    .bind(payload.supplier_id)
    .fetch_one(&mut *tx)
    .await
    .map_err(AppError::from_sqlx)?;

    if !supplier_exists {
        return Err(AppError::NotFound(
            "Supplier not found".to_string()
        ));
    }

    // สร้าง Purchase Order
    let purchase_order = sqlx::query_as::<_, PurchaseOrder>(
        r#"
        INSERT INTO purchase_orders
            (supplier_id, created_by, status)
        VALUES
            ($1, $2, 'PENDING')
        RETURNING
            id,
            supplier_id,
            created_by,
            status,
            created_at
        "#
    )
    .bind(payload.supplier_id)
    .bind(user_id)
    .fetch_one(&mut *tx)
    .await
    .map_err(AppError::from_sqlx)?;

    // เพิ่มรายการสินค้าใน Purchase Order
    for item in &payload.items {

        // ตรวจสอบว่า Product มีอยู่จริง
        let product_exists = sqlx::query_scalar::<_, bool>(
            "SELECT EXISTS(SELECT 1 FROM products WHERE id = $1)"
        )
        .bind(item.product_id)
        .fetch_one(&mut *tx)
        .await
        .map_err(AppError::from_sqlx)?;

        if !product_exists {
            return Err(AppError::NotFound(
                format!("Product ID {} not found", item.product_id)
            ));
        }

        sqlx::query(
            r#"
            INSERT INTO purchase_order_items
                (purchase_order_id, product_id, quantity, unit_cost)
            VALUES
                ($1, $2, $3, $4::NUMERIC)
            "#
        )
        .bind(purchase_order.id)
        .bind(item.product_id)
        .bind(item.quantity)
        .bind(&item.unit_cost)
        .execute(&mut *tx)
        .await
        .map_err(AppError::from_sqlx)?;
    }

    // ดึงรายการสินค้ากลับมา
    let items = sqlx::query_as::<_, PurchaseOrderItem>(
        r#"
        SELECT
            id,
            purchase_order_id,
            product_id,
            quantity,
            unit_cost::TEXT AS unit_cost
        FROM purchase_order_items
        WHERE purchase_order_id = $1
        ORDER BY id
        "#
    )
    .bind(purchase_order.id)
    .fetch_all(&mut *tx)
    .await
    .map_err(AppError::from_sqlx)?;

    // ยืนยัน Transaction
    tx.commit()
        .await
        .map_err(AppError::from_sqlx)?;

    Ok(Json(PurchaseOrderDetail {
        purchase_order,
        items,
    }))
}

pub async fn get_purchase_orders(
    State(pool): State<PgPool>,
    Query(params): Query<PurchaseOrderQuery>,
) -> Result<Json<PurchaseOrderListResponse>, AppError> {

    let page = params.page.unwrap_or(1);
    let limit = params.limit.unwrap_or(10);

    if page < 1 || limit < 1 || limit > 100 {
        return Err(AppError::BadRequest(
            "Invalid pagination parameters".to_string()
        ));
    }

    let offset = (page - 1) * limit;

    // ตรวจสอบ Status
    if let Some(status) = &params.status {
        let allowed_statuses = [
            "PENDING",
            "PARTIAL",
            "RECEIVED",
            "CANCELLED",
        ];

        if !allowed_statuses.contains(&status.as_str()) {
            return Err(AppError::BadRequest(
                "Invalid purchase order status".to_string()
            ));
        }
    }

    // นับจำนวน Purchase Orders
    let total = sqlx::query_scalar::<_, i64>(
        r#"
        SELECT COUNT(*)
        FROM purchase_orders po
        WHERE
            ($1::BIGINT IS NULL OR po.supplier_id = $1)
            AND
            ($2::VARCHAR IS NULL OR po.status = $2)
        "#
    )
    .bind(params.supplier_id)
    .bind(&params.status)
    .fetch_one(&pool)
    .await
    .map_err(AppError::from_sqlx)?;

    // ดึงรายการ Purchase Orders
    let data = sqlx::query_as::<_, PurchaseOrderListItem>(
        r#"
        SELECT
            po.id,
            po.supplier_id,
            s.name AS supplier_name,
            po.created_by,
            po.status,
            po.created_at
        FROM purchase_orders po
        JOIN suppliers s ON s.id = po.supplier_id
        WHERE
            ($1::BIGINT IS NULL OR po.supplier_id = $1)
            AND
            ($2::VARCHAR IS NULL OR po.status = $2)
        ORDER BY po.created_at DESC, po.id DESC
        LIMIT $3 OFFSET $4
        "#
    )
    .bind(params.supplier_id)
    .bind(&params.status)
    .bind(limit)
    .bind(offset)
    .fetch_all(&pool)
    .await
    .map_err(AppError::from_sqlx)?;

    let total_pages = (total + limit - 1) / limit;

    Ok(Json(PurchaseOrderListResponse {
        data,
        pagination: PurchaseOrderPagination {
            page,
            limit,
            total,
            total_pages,
        },
    }))
}

pub async fn get_purchase_order_by_id(
    State(pool): State<PgPool>,
    Path(id): Path<i64>,
) -> Result<Json<PurchaseOrderFullDetail>, AppError> {

    if id <= 0 {
        return Err(AppError::BadRequest(
            "Invalid purchase order ID".to_string()
        ));
    }

    // ดึงข้อมูล Purchase Order และ Supplier
    let order = sqlx::query_as::<_, PurchaseOrderHeader>(
        r#"
        SELECT
            po.id,
            po.supplier_id,
            s.name AS supplier_name,
            po.created_by,
            po.status,
            po.created_at,
            COALESCE(
                SUM(poi.quantity * poi.unit_cost),
                0
            )::TEXT AS total_amount
        FROM purchase_orders po
        JOIN suppliers s ON s.id = po.supplier_id
        LEFT JOIN purchase_order_items poi
            ON poi.purchase_order_id = po.id
        WHERE po.id = $1
        GROUP BY
            po.id,
            po.supplier_id,
            s.name,
            po.created_by,
            po.status,
            po.created_at
        "#
    )
    .bind(id)
    .fetch_optional(&pool)
    .await
    .map_err(AppError::from_sqlx)?
    .ok_or_else(|| {
        AppError::NotFound("Purchase order not found".to_string())
    })?;

    // ดึงรายการสินค้า
    let items = sqlx::query_as::<_, PurchaseOrderDetailItem>(
        r#"
        SELECT
            poi.id,
            poi.product_id,
            p.name AS product_name,
            poi.quantity,
            poi.unit_cost::TEXT AS unit_cost,
            (poi.quantity * poi.unit_cost)::TEXT AS subtotal
        FROM purchase_order_items poi
        JOIN products p ON p.id = poi.product_id
        WHERE poi.purchase_order_id = $1
        ORDER BY poi.id
        "#
    )
    .bind(id)
    .fetch_all(&pool)
    .await
    .map_err(AppError::from_sqlx)?;

    Ok(Json(PurchaseOrderFullDetail {
        id: order.id,
        supplier_id: order.supplier_id,
        supplier_name: order.supplier_name,
        created_by: order.created_by,
        status: order.status,
        created_at: order.created_at,
        total_amount: order.total_amount,
        items,
    }))
}

pub async fn receive_purchase_order(
    State(pool): State<PgPool>,
    Path(id): Path<i64>,
    Extension(claims): Extension<Claims>,
    Json(payload): Json<ReceivePurchaseOrder>,
) -> Result<Json<serde_json::Value>, AppError> {

    payload
        .validate()
        .map_err(|e| AppError::BadRequest(e.to_string()))?;

    if id <= 0 {
        return Err(AppError::BadRequest(
            "Invalid purchase order ID".to_string()
        ));
    }

    let user_id = claims.sub
        .parse::<i64>()
        .map_err(|_| AppError::BadRequest("Invalid user ID".to_string()))?;

    let mut tx = pool.begin().await.map_err(AppError::from_sqlx)?;

    // Lock Purchase Order
    let status = sqlx::query_scalar::<_, String>(
        "SELECT status FROM purchase_orders WHERE id = $1 FOR UPDATE"
    )
    .bind(id)
    .fetch_optional(&mut *tx)
    .await
    .map_err(AppError::from_sqlx)?
    .ok_or_else(|| AppError::NotFound(
        "Purchase order not found".to_string()
    ))?;

    if status != "PENDING" {
        return Err(AppError::BadRequest(
            "Purchase order is not pending".to_string()
        ));
    }

    // โหลดรายการสินค้าที่สั่งซื้อ
    let order_items = sqlx::query_as::<_, (i64, i32)>(
        r#"
        SELECT product_id, quantity
        FROM purchase_order_items
        WHERE purchase_order_id = $1
        ORDER BY product_id
        FOR UPDATE
        "#
    )
    .bind(id)
    .fetch_all(&mut *tx)
    .await
    .map_err(AppError::from_sqlx)?;

    // ตรวจสอบจำนวนสินค้าที่รับ
    if payload.items.len() != order_items.len() {
        return Err(AppError::BadRequest(
            "Received items do not match purchase order".to_string()
        ));
    }

    for order_item in &order_items {
        let received_item = payload.items.iter()
            .find(|item| item.product_id == order_item.0)
            .ok_or_else(|| AppError::BadRequest(
                "Missing purchase order item".to_string()
            ))?;

        if received_item.quantity != order_item.1 {
            return Err(AppError::BadRequest(
                "Received quantity must match ordered quantity".to_string()
            ));
        }
    }

    // เพิ่ม Stock และสร้าง Stock Movement
    for item in &payload.items {

        let current_stock = sqlx::query_scalar::<_, i32>(
            "SELECT stock FROM products WHERE id = $1 FOR UPDATE"
        )
        .bind(item.product_id)
        .fetch_optional(&mut *tx)
        .await
        .map_err(AppError::from_sqlx)?
        .ok_or_else(|| AppError::NotFound(
            "Product not found".to_string()
        ))?;

        let new_stock = current_stock.checked_add(item.quantity)
            .ok_or_else(|| AppError::BadRequest(
                "Stock quantity overflow".to_string()
            ))?;

        sqlx::query(
            "UPDATE products SET stock = $1 WHERE id = $2"
        )
        .bind(new_stock)
        .bind(item.product_id)
        .execute(&mut *tx)
        .await
        .map_err(AppError::from_sqlx)?;

        sqlx::query(
            r#"
            INSERT INTO stock_movements
                (product_id, user_id, movement_type, quantity,
                 reference_type, reference_id, note)
            VALUES
                ($1, $2, 'IN', $3, 'PURCHASE_ORDER', $4, $5)
            "#
        )
        .bind(item.product_id)
        .bind(user_id)
        .bind(item.quantity)
        .bind(id)
        .bind(format!("รับสินค้าจาก Purchase Order #{}", id))
        .execute(&mut *tx)
        .await
        .map_err(AppError::from_sqlx)?;
    }

    // เปลี่ยนสถานะ PO
    sqlx::query(
        "UPDATE purchase_orders SET status = 'RECEIVED' WHERE id = $1"
    )
    .bind(id)
    .execute(&mut *tx)
    .await
    .map_err(AppError::from_sqlx)?;

    tx.commit().await.map_err(AppError::from_sqlx)?;

    Ok(Json(serde_json::json!({
        "message": "Purchase order received successfully",
        "purchase_order_id": id,
        "status": "RECEIVED"
    })))
}

pub async fn get_purchase_order_receipts(
    State(pool): State<PgPool>,
    Path(id): Path<i64>,
) -> Result<Json<Vec<PurchaseOrderReceiptHistoryResponse>>, AppError> {
    if id <= 0 {
        return Err(AppError::BadRequest(
            "Invalid purchase order ID".to_string(),
        ));
    }

    // ตรวจสอบว่า Purchase Order มีอยู่จริง
    let exists = sqlx::query_scalar::<_, bool>(
        "SELECT EXISTS(
            SELECT 1
            FROM purchase_orders
            WHERE id = $1
        )",
    )
    .bind(id)
    .fetch_one(&pool)
    .await
    .map_err(AppError::from_sqlx)?;

    if !exists {
        return Err(AppError::NotFound(
            "Purchase order not found".to_string(),
        ));
    }

    // ดึงประวัติการรับสินค้าทั้งหมด
    let receipts = sqlx::query_as::<_, PurchaseOrderReceiptHistory>(
        "SELECT
            por.id,
            por.purchase_order_id,
            por.received_by,
            u.name AS receiver_name,
            por.note,
            por.received_at
        FROM purchase_order_receipts por
        LEFT JOIN users u
            ON u.id = por.received_by
        WHERE por.purchase_order_id = $1
        ORDER BY por.received_at DESC, por.id DESC",
    )
    .bind(id)
    .fetch_all(&pool)
    .await
    .map_err(AppError::from_sqlx)?;

    // ดึงรายการสินค้าของประวัติการรับทั้งหมด
    let items = sqlx::query_as::<_, PurchaseOrderReceiptHistoryItem>(
        "SELECT
            pri.receipt_id,
            pri.purchase_order_item_id,
            poi.product_id,
            p.name AS product_name,
            pri.quantity
        FROM purchase_order_receipt_items pri
        JOIN purchase_order_items poi
            ON poi.id = pri.purchase_order_item_id
        JOIN products p
            ON p.id = poi.product_id
        JOIN purchase_order_receipts por
            ON por.id = pri.receipt_id
        WHERE por.purchase_order_id = $1
        ORDER BY pri.receipt_id, pri.id",
    )
    .bind(id)
    .fetch_all(&pool)
    .await
    .map_err(AppError::from_sqlx)?;

    // จัดกลุ่มรายการสินค้าแยกตาม receipt_id
    let mut grouped_items: std::collections::HashMap<
        i64,
        Vec<PurchaseOrderReceiptHistoryItem>,
    > = std::collections::HashMap::new();

    for item in items {
        grouped_items
            .entry(item.receipt_id)
            .or_default()
            .push(item);
    }

    // รวมข้อมูลประวัติและรายการสินค้าเข้าด้วยกัน
    let response = receipts
        .into_iter()
        .map(|receipt| {
            let receipt_items = grouped_items
                .remove(&receipt.id)
                .unwrap_or_default();

            PurchaseOrderReceiptHistoryResponse {
                id: receipt.id,
                purchase_order_id: receipt.purchase_order_id,
                received_by: receipt.received_by,
                receiver_name: receipt.receiver_name,
                note: receipt.note,
                received_at: receipt.received_at,
                items: receipt_items,
            }
        })
        .collect();

    Ok(Json(response))
}

pub async fn get_purchase_order_summary(
    State(pool): State<PgPool>,
    Path(id): Path<i64>,
) -> Result<Json<PurchaseOrderSummaryResponse>, AppError> {
    if id <= 0 {
        return Err(AppError::BadRequest(
            "Invalid purchase order ID".to_string(),
        ));
    }

    // 1. ดึงข้อมูลหัวใบสั่งซื้อ
    let header = sqlx::query_as::<_, PurchaseOrderSummaryHeader>(
        "SELECT
            po.id,
            po.supplier_id,
            s.name AS supplier_name,
            po.status,
            po.created_at
        FROM purchase_orders po
        JOIN suppliers s
            ON s.id = po.supplier_id
        WHERE po.id = $1",
    )
    .bind(id)
    .fetch_optional(&pool)
    .await
    .map_err(AppError::from_sqlx)?
    .ok_or_else(|| {
        AppError::NotFound("Purchase order not found".to_string())
    })?;

    // 2. ดึงจำนวนที่สั่ง รับแล้ว และค้างรับของแต่ละรายการ
    let items = sqlx::query_as::<_, PurchaseOrderRemainingItem>(
        "SELECT
            poi.id AS purchase_order_item_id,
            poi.product_id,
            p.name AS product_name,
            poi.quantity::BIGINT AS ordered_quantity,

            COALESCE(
                (
                    SELECT SUM(pri.quantity)
                    FROM purchase_order_receipt_items pri
                    WHERE pri.purchase_order_item_id = poi.id
                ),
                0
            )::BIGINT AS received_quantity,

            GREATEST(
                poi.quantity::BIGINT - COALESCE(
                    (
                        SELECT SUM(pri.quantity)
                        FROM purchase_order_receipt_items pri
                        WHERE pri.purchase_order_item_id = poi.id
                    ),
                    0
                ),
                0
            )::BIGINT AS remaining_quantity,

            poi.unit_cost::TEXT AS unit_cost

        FROM purchase_order_items poi
        JOIN products p
            ON p.id = poi.product_id
        WHERE poi.purchase_order_id = $1
        ORDER BY poi.id",
    )
    .bind(id)
    .fetch_all(&pool)
    .await
    .map_err(AppError::from_sqlx)?;

    // 3. คำนวณยอดรวม
    let total_items = items.len();

    let total_ordered_quantity: i64 =
        items.iter().map(|item| item.ordered_quantity).sum();

    let total_received_quantity: i64 =
        items.iter().map(|item| item.received_quantity).sum();

    let total_remaining_quantity: i64 =
        items.iter().map(|item| item.remaining_quantity).sum();

    // 4. สร้าง Response
    Ok(Json(PurchaseOrderSummaryResponse {
        id: header.id,
        supplier_id: header.supplier_id,
        supplier_name: header.supplier_name,
        status: header.status,
        created_at: header.created_at,
        total_items,
        total_ordered_quantity,
        total_received_quantity,
        total_remaining_quantity,
        items,
    }))
}

pub async fn cancel_purchase_order(
    State(pool): State<PgPool>,
    Path(id): Path<i64>,
    Json(payload): Json<CancelPurchaseOrder>,
) -> Result<Json<CancelPurchaseOrderResponse>, AppError> {
    payload
        .validate()
        .map_err(|e| AppError::BadRequest(e.to_string()))?;

    if id <= 0 {
        return Err(AppError::BadRequest(
            "Invalid purchase order ID".to_string(),
        ));
    }

    let mut tx = pool.begin().await.map_err(AppError::from_sqlx)?;

    // Lock PO เพื่อป้องกันการแก้ไขพร้อมกัน
    let status = sqlx::query_scalar::<_, String>(
        "SELECT status
         FROM purchase_orders
         WHERE id = $1
         FOR UPDATE",
    )
    .bind(id)
    .fetch_optional(&mut *tx)
    .await
    .map_err(AppError::from_sqlx)?
    .ok_or_else(|| {
        AppError::NotFound("Purchase order not found".to_string())
    })?;

    // อนุญาตให้ยกเลิกเฉพาะ PENDING
    if status != "PENDING" {
        return Err(AppError::BadRequest(
            format!("Cannot cancel purchase order with status: {}", status),
        ));
    }

    // ป้องกันกรณีมีประวัติการรับสินค้าแล้ว
    let has_receipts = sqlx::query_scalar::<_, bool>(
        "SELECT EXISTS(
            SELECT 1
            FROM purchase_order_receipts
            WHERE purchase_order_id = $1
        )",
    )
    .bind(id)
    .fetch_one(&mut *tx)
    .await
    .map_err(AppError::from_sqlx)?;

    if has_receipts {
        return Err(AppError::BadRequest(
            "Cannot cancel purchase order with receiving history".to_string(),
        ));
    }

    // เปลี่ยนสถานะเป็น CANCELLED
    sqlx::query(
        "UPDATE purchase_orders
         SET status = 'CANCELLED'
         WHERE id = $1",
    )
    .bind(id)
    .execute(&mut *tx)
    .await
    .map_err(AppError::from_sqlx)?;

    tx.commit().await.map_err(AppError::from_sqlx)?;

    Ok(Json(CancelPurchaseOrderResponse {
        message: payload.reason
            .map(|reason| format!("Purchase order cancelled: {}", reason))
            .unwrap_or_else(|| "Purchase order cancelled successfully".to_string()),
        purchase_order_id: id,
        status: "CANCELLED".to_string(),
    }))
}