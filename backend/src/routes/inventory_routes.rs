use axum::{
    middleware,
    routing::{get, post},
    Router,
};

use sqlx::PgPool;

use crate::{
    middleware::auth_middleware::auth_middleware,
    middleware::role_middleware::product_manager,
};

use crate::handlers::inventory_handler::{
    get_low_stock_products,
    get_inventory_valuation,
};

use crate::handlers::inventory_handler::reconcile_inventory;

pub fn inventory_routes(pool: PgPool) -> Router {
    Router::new()
        .route(
            "/api/inventory/low-stock",
            get(get_low_stock_products),
        )
        .route(
            "/api/inventory/valuation", 
            get(get_inventory_valuation)
        )
        .route(
            "/api/inventory/{id}/reconcile",
            post(reconcile_inventory)
        )
        .route_layer(middleware::from_fn(product_manager))
        .route_layer(middleware::from_fn(auth_middleware))
        .with_state(pool)
}
