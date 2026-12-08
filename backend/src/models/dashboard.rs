use serde::Serialize;
use sqlx::FromRow;

#[derive(Debug, Serialize, FromRow)]
pub struct DashboardStatistics {
    pub total_products: i64,
    pub out_of_stock_products: i64,
    pub low_stock_products: i64,
    pub total_suppliers: i64,
    pub total_purchase_orders: i64,
    pub pending_purchase_orders: i64,
    pub total_inventory_value: String,
    pub total_stock_in: i64,
    pub total_stock_out: i64,
}

#[derive(Debug, Serialize, sqlx::FromRow)]
pub struct StockMovementChartItem {
    pub date: String,
    pub stock_in: i64,
    pub stock_out: i64,
}

#[derive(Debug, Serialize, sqlx::FromRow)]
pub struct PurchaseOrderStatusChartItem {
    pub status: String,
    pub total: i64,
}

#[derive(Debug, Serialize)]
pub struct DashboardChartsResponse {
    pub stock_movements: Vec<StockMovementChartItem>,
    pub purchase_order_status: Vec<PurchaseOrderStatusChartItem>,
}