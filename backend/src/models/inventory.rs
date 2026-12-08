use serde::{Deserialize, Serialize};
use sqlx::FromRow;

#[derive(Debug, Deserialize)]
pub struct LowStockQuery {
    pub level: Option<String>,
    pub page: Option<i64>,
    pub limit: Option<i64>,
}

#[derive(Debug, Serialize, FromRow)]
pub struct LowStockItem {
    pub product_id: i64,
    pub product_name: String,
    pub stock: i32,
    pub alert_level: String,
}

#[derive(Debug, Serialize)]
pub struct LowStockResponse {
    pub page: i64,
    pub limit: i64,
    pub total: i64,
    pub total_pages: i64,
    pub out_of_stock: i64,
    pub critical: i64,
    pub low_stock: i64,
    pub data: Vec<LowStockItem>,
}
#[derive(Debug, Deserialize)]
pub struct InventoryValuationQuery {
    pub page: Option<i64>,
    pub limit: Option<i64>,
}

#[derive(Debug, Serialize, sqlx::FromRow)]
pub struct InventoryValuationSummary {
    pub total_products: i64,
    pub total_units: i64,
    pub total_inventory_value: String,
}

#[derive(Debug, Serialize, sqlx::FromRow)]
pub struct CategoryValuation {
    pub category_id: Option<i64>,
    pub category_name: String,
    pub product_count: i64,
    pub total_units: i64,
    pub inventory_value: String,
}

#[derive(Debug, Serialize, sqlx::FromRow)]
pub struct ProductValuation {
    pub product_id: i64,
    pub product_name: String,
    pub category_name: String,
    pub stock: i32,
    pub unit_price: String,
    pub inventory_value: String,
}

#[derive(Debug, Serialize)]
pub struct InventoryValuationResponse {
    pub summary: InventoryValuationSummary,
    pub categories: Vec<CategoryValuation>,
    pub page: i64,
    pub limit: i64,
    pub total: i64,
    pub total_pages: i64,
    pub products: Vec<ProductValuation>,
}

#[derive(Debug, Deserialize)]
pub struct InventoryCountRequest {
    pub actual_stock: i32,
    pub note: String,
}

#[derive(Debug, Serialize)]
pub struct InventoryCountResponse {
    pub product_id: i64,
    pub product_name: String,
    pub previous_stock: i32,
    pub actual_stock: i32,
    pub difference: i32,
    pub message: String,
}