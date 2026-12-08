use serde::{Deserialize, Serialize};
use sqlx::FromRow;

#[derive(Debug, Deserialize)]
pub struct SalesReportQuery {
    pub from_date: Option<String>,
    pub to_date: Option<String>,
    pub page: Option<i64>,
    pub limit: Option<i64>,
}

#[derive(Debug, Serialize, FromRow)]
pub struct SalesSummary {
    pub total_sales: i64,
    pub total_quantity: i64,
    pub total_revenue: String,
}

#[derive(Debug, Serialize, FromRow)]
pub struct DailySalesItem {
    pub date: String,
    pub total_orders: i64,
    pub total_quantity: i64,
    pub total_revenue: String,
}

#[derive(Debug, Serialize, FromRow)]
pub struct SalesItem {
    pub sale_id: i64,
    pub product_id: i64,
    pub product_name: String,
    pub quantity: i32,
    pub total_price: String,
    pub created_at: String,
}

#[derive(Debug, Serialize)]
pub struct SalesReportResponse {
    pub summary: SalesSummary,
    pub daily_sales: Vec<DailySalesItem>,
    pub page: i64,
    pub limit: i64,
    pub total: i64,
    pub total_pages: i64,
    pub data: Vec<SalesItem>,
}