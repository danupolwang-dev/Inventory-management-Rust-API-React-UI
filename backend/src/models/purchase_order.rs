use serde::{Deserialize, Serialize};
use validator::{Validate, ValidationError};

fn validate_unit_cost(value: &str) -> Result<(), ValidationError> {
    match value.parse::<f64>() {
        Ok(cost) if cost.is_finite() && cost >= 0.0 => Ok(()),
        _ => Err(ValidationError::new("invalid_unit_cost")),
    }
}

// ข้อมูลใบสั่งซื้อ
#[derive(Debug, Serialize, sqlx::FromRow)]
pub struct PurchaseOrder {
    pub id: i64,
    pub supplier_id: i64,
    pub created_by: Option<i64>,
    pub status: String,
    pub created_at: chrono::DateTime<chrono::Utc>,
}

// รายละเอียดสินค้าในใบสั่งซื้อ
#[derive(Debug, Serialize, sqlx::FromRow)]
pub struct PurchaseOrderItem {
    pub id: i64,
    pub purchase_order_id: i64,
    pub product_id: i64,
    pub quantity: i32,
    pub unit_cost: String,
}

// ข้อมูลสินค้าแต่ละรายการที่ส่งเข้ามา
#[derive(Debug, Deserialize, Serialize, Validate)]
pub struct CreatePurchaseOrderItem {
    #[validate(range(min = 1))]
    pub product_id: i64,

    #[validate(range(min = 1))]
    pub quantity: i32,

    #[validate(custom(function = "validate_unit_cost"))]
    pub unit_cost: String,
}

// ข้อมูลสำหรับสร้างใบสั่งซื้อ
#[derive(Debug, Deserialize, Validate)]
pub struct CreatePurchaseOrder {
    #[validate(range(min = 1))]
    pub supplier_id: i64,

    #[validate(length(min = 1))]
    pub items: Vec<CreatePurchaseOrderItem>,
}

// ข้อมูลใบสั่งซื้อพร้อมรายการสินค้า
#[derive(Debug, Serialize)]
pub struct PurchaseOrderDetail {
    pub purchase_order: PurchaseOrder,
    pub items: Vec<PurchaseOrderItem>,
}

#[derive(Debug, Deserialize)]
pub struct PurchaseOrderQuery {
    pub page: Option<i64>,
    pub limit: Option<i64>,
    pub supplier_id: Option<i64>,
    pub status: Option<String>,
}

#[derive(Debug, Serialize, sqlx::FromRow)]
pub struct PurchaseOrderListItem {
    pub id: i64,
    pub supplier_id: i64,
    pub supplier_name: String,
    pub created_by: Option<i64>,
    pub status: String,
    pub created_at: chrono::DateTime<chrono::Utc>,
}

#[derive(Debug, Serialize)]
pub struct PurchaseOrderPagination {
    pub page: i64,
    pub limit: i64,
    pub total: i64,
    pub total_pages: i64,
}

#[derive(Debug, Serialize)]
pub struct PurchaseOrderListResponse {
    pub data: Vec<PurchaseOrderListItem>,
    pub pagination: PurchaseOrderPagination,
}

#[derive(Debug, Serialize, sqlx::FromRow)]
pub struct PurchaseOrderDetailItem {
    pub id: i64,
    pub product_id: i64,
    pub product_name: String,
    pub quantity: i32,
    pub unit_cost: String,
    pub subtotal: String,
}

#[derive(Debug, sqlx::FromRow)]
pub struct PurchaseOrderHeader {
    pub id: i64,
    pub supplier_id: i64,
    pub supplier_name: String,
    pub created_by: Option<i64>,
    pub status: String,
    pub created_at: chrono::DateTime<chrono::Utc>,
    pub total_amount: String,
}

#[derive(Debug, Serialize)]
pub struct PurchaseOrderFullDetail {
    pub id: i64,
    pub supplier_id: i64,
    pub supplier_name: String,
    pub created_by: Option<i64>,
    pub status: String,
    pub created_at: chrono::DateTime<chrono::Utc>,
    pub total_amount: String,
    pub items: Vec<PurchaseOrderDetailItem>,
}

#[derive(Debug, Deserialize, Serialize, Validate)]
pub struct ReceivePurchaseOrderItem {
    #[validate(range(min = 1))]
    pub product_id: i64,

    #[validate(range(min = 1))]
    pub quantity: i32,
}

#[derive(Debug, Deserialize, Validate)]
pub struct ReceivePurchaseOrder {
    #[validate(length(min = 1))]
    pub items: Vec<ReceivePurchaseOrderItem>,
}

#[derive(Debug, Serialize, sqlx::FromRow)]
pub struct PurchaseOrderReceiptHistory {
    pub id: i64,
    pub purchase_order_id: i64,
    pub received_by: Option<i64>,
    pub receiver_name: Option<String>,
    pub note: Option<String>,
    pub received_at: chrono::DateTime<chrono::Utc>,
}

#[derive(Debug, Serialize, sqlx::FromRow)]
pub struct PurchaseOrderReceiptHistoryItem {
    pub receipt_id: i64,
    pub purchase_order_item_id: i64,
    pub product_id: i64,
    pub product_name: String,
    pub quantity: i32,
}

#[derive(Debug, Serialize)]
pub struct PurchaseOrderReceiptHistoryResponse {
    pub id: i64,
    pub purchase_order_id: i64,
    pub received_by: Option<i64>,
    pub receiver_name: Option<String>,
    pub note: Option<String>,
    pub received_at: chrono::DateTime<chrono::Utc>,
    pub items: Vec<PurchaseOrderReceiptHistoryItem>,
}

#[derive(Debug, Serialize, sqlx::FromRow)]
pub struct PurchaseOrderSummaryHeader {
    pub id: i64,
    pub supplier_id: i64,
    pub supplier_name: String,
    pub status: String,
    pub created_at: chrono::DateTime<chrono::Utc>,
}

#[derive(Debug, Serialize, sqlx::FromRow)]
pub struct PurchaseOrderRemainingItem {
    pub purchase_order_item_id: i64,
    pub product_id: i64,
    pub product_name: String,
    pub ordered_quantity: i64,
    pub received_quantity: i64,
    pub remaining_quantity: i64,
    pub unit_cost: String,
}

#[derive(Debug, Serialize)]
pub struct PurchaseOrderSummaryResponse {
    pub id: i64,
    pub supplier_id: i64,
    pub supplier_name: String,
    pub status: String,
    pub created_at: chrono::DateTime<chrono::Utc>,
    pub total_items: usize,
    pub total_ordered_quantity: i64,
    pub total_received_quantity: i64,
    pub total_remaining_quantity: i64,
    pub items: Vec<PurchaseOrderRemainingItem>,
}

#[derive(Debug, Deserialize, Validate)]
pub struct CancelPurchaseOrder {
    #[validate(length(max = 500))]
    pub reason: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct CancelPurchaseOrderResponse {
    pub message: String,
    pub purchase_order_id: i64,
    pub status: String,
}