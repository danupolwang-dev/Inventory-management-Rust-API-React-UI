use axum::{
    middleware,
    routing::{get, post},
    Router,
};

use sqlx::PgPool;

use crate::handlers::stock_handler::{
    adjust_stock,
    create_stock_movement,
    get_stock_movements,
};
use crate::middleware::auth_middleware::auth_middleware;
use crate::middleware::role_middleware::product_manager;

pub fn stock_routes(pool: PgPool) -> Router {
    Router::new()
        .route(
            "/api/stock-movements",
            get(get_stock_movements)
                .post(create_stock_movement),
        )
        .route(
            "/api/stock-movements/adjust",
            post(adjust_stock),
        )
        .route_layer(middleware::from_fn(product_manager))
        .route_layer(middleware::from_fn(auth_middleware))
        .with_state(pool)
}