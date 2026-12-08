use serde::{Deserialize, Serialize};
use validator::Validate;

#[derive(Debug, Serialize, sqlx::FromRow)]
pub struct StockMovement {
    pub id: i64,
    pub product_id: i64,
    pub user_id: i64,
    pub movement_type: String,
    pub quantity: i32,
    pub note: Option<String>,
    pub created_at: chrono::DateTime<chrono::Utc>,
}

#[derive(Debug, Deserialize, Validate)]
pub struct CreateStockMovement {
    pub product_id: i64,

    #[validate(length(min = 1))]
    pub movement_type: String,

    #[validate(range(min = 1))]
    pub quantity: i32,

    pub note: Option<String>,
}

// ==========================================
// Stock Movement History
// ==========================================

#[derive(Debug, Serialize, sqlx::FromRow)]
pub struct StockMovementHistory {
    pub id: i64,
    pub product_id: i64,
    pub product_name: String,
    pub user_id: Option<i64>,
    pub user_name: Option<String>,
    pub movement_type: String,
    pub quantity: i32,
    pub reference_type: Option<String>,
    pub reference_id: Option<i64>,
    pub note: Option<String>,
    pub created_at: chrono::DateTime<chrono::Utc>,
}

// ==========================================
// Stock Movement Query
// ==========================================

#[derive(Debug, Deserialize)]
pub struct StockMovementQuery {
    pub page: Option<i64>,
    pub limit: Option<i64>,
    pub product_id: Option<i64>,
    pub movement_type: Option<String>,
}

// ==========================================
// Pagination Response
// ==========================================

#[derive(Debug, Serialize)]
pub struct StockMovementPagination {
    pub page: i64,
    pub limit: i64,
    pub total: i64,
    pub total_pages: i64,
}

#[derive(Debug, Serialize)]
pub struct StockMovementHistoryResponse {
    pub data: Vec<StockMovementHistory>,
    pub pagination: StockMovementPagination,
}

// ==========================================
// Stock Adjustment Request
// ==========================================

#[derive(Debug, Deserialize, Validate)]
pub struct StockAdjustment {
    pub product_id: i64,

    #[validate(range(min = 0))]
    pub actual_stock: i32,

    pub note: Option<String>,
}