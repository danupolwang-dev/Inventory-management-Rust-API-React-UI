use axum::{
    middleware,
    routing::get,
    Router,
};
use sqlx::PgPool;

use crate::{
    handlers::sales_handler::get_sales_report,
    middleware::{
        auth_middleware::auth_middleware,
        role_middleware::product_manager,
    },
};

pub fn sales_routes(pool: PgPool) -> Router {
    Router::new()
        .route(
            "/api/sales/report",
            get(get_sales_report)
        )
        .route_layer(middleware::from_fn(product_manager))
        .route_layer(middleware::from_fn(auth_middleware))
        .with_state(pool)
}