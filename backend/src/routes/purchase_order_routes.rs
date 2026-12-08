use axum::{
    middleware,
    routing::{get, post},
    Router,
};
use sqlx::PgPool;

use crate::{
    handlers::purchase_order_handler::{
        cancel_purchase_order,
        create_purchase_order,
        get_purchase_order_by_id,
        get_purchase_order_receipts,
        get_purchase_order_summary,
        get_purchase_orders,
        receive_purchase_order,
    },
    middleware::{
        auth_middleware::auth_middleware,
        role_middleware::product_manager,
    },
};

pub fn purchase_order_routes(pool: PgPool) -> Router {
    Router::new()
        .route(
            "/api/purchase-orders",
            get(get_purchase_orders).post(create_purchase_order),
        )
        .route(
            "/api/purchase-orders/{id}",
            get(get_purchase_order_by_id),
        )
        .route(
            "/api/purchase-orders/{id}/receive",
            post(receive_purchase_order),
        )
        .route(
            "/api/purchase-orders/{id}/receipts",
            get(get_purchase_order_receipts),
        )
        .route(
            "/api/purchase-orders/{id}/summary",
            get(get_purchase_order_summary),
        )
        .route(
            "/api/purchase-orders/{id}/cancel",
            post(cancel_purchase_order),
        )
        .route_layer(middleware::from_fn(product_manager))
        .route_layer(middleware::from_fn(auth_middleware))
        .with_state(pool)
}
