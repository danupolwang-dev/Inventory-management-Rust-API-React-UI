use serde::{Deserialize, Serialize};
use validator::Validate;

#[derive(Debug, Serialize, sqlx::FromRow)]
pub struct Supplier {
    pub id: i64,
    pub name: String,
    pub phone: Option<String>,
    pub email: Option<String>,
    pub address: Option<String>,
}

#[derive(Debug, Deserialize, Validate)]
pub struct CreateSupplier {
    #[validate(length(min = 1, max = 255))]
    pub name: String,

    #[validate(email)]
    pub email: Option<String>,

    pub phone: Option<String>,

    pub address: Option<String>,
}

#[derive(Debug, Deserialize, Validate)]
pub struct UpdateSupplier {
    #[validate(length(min = 1, max = 255))]
    pub name: String,

    #[validate(email)]
    pub email: Option<String>,

    pub phone: Option<String>,

    pub address: Option<String>,
}

#[derive(Debug, Serialize, sqlx::FromRow)]
pub struct SupplierPerformance {
    pub supplier_id: i64,
    pub supplier_name: String,
    pub total_purchase_orders: i64,
    pub completed_purchase_orders: i64,
    pub open_purchase_orders: i64,
    pub cancelled_purchase_orders: i64,
    pub total_order_value: String,
    pub ordered_quantity: i64,
    pub received_quantity: i64,
}

#[derive(Debug, Deserialize)]
pub struct SupplierRankingQuery {
    pub sort: Option<String>,
    pub page: Option<i64>,
    pub limit: Option<i64>,
}

#[derive(Debug, Serialize)]
pub struct SupplierRankingItem {
    pub rank: i64,
    pub supplier_id: i64,
    pub supplier_name: String,
    pub total_purchase_orders: i64,
    pub total_purchase_value: String,
    pub ordered_quantity: i64,
    pub received_quantity: i64,
    pub receiving_rate: f64,
}

#[derive(Debug, Serialize)]
pub struct SupplierRankingResponse {
    pub sort: String,
    pub page: i64,
    pub limit: i64,
    pub total: i64,
    pub total_pages: i64,
    pub data: Vec<SupplierRankingItem>,
}

