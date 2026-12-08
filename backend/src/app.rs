use axum::{
    http::{
        header::{AUTHORIZATION, CONTENT_TYPE},
        HeaderValue, Method,
    },
    middleware as axum_middleware,
    routing::get,
    Router,
};

use sqlx::PgPool;
use tower_http::cors::CorsLayer;

use crate::{
    middleware::rate_limit::{rate_limit, RateLimitState},
    routes::{
        audit_routes::audit_routes,
        auth_routes::auth_routes,
        category_routes::category_routes,
        dashboard_routes::dashboard_routes,
        inventory_routes::inventory_routes,
        product_routes::product_routes,
        purchase_order_routes::purchase_order_routes,
        sales_routes::sales_routes,
        stock_routes::stock_routes,
        supplier_routes::supplier_routes,
    },
};

// CORS origins come from CORS_ORIGINS (comma-separated) or dev defaults.
fn cors_layer() -> CorsLayer {
    let origins: Vec<HeaderValue> = std::env::var("CORS_ORIGINS")
        .unwrap_or_else(|_| {
            "http://localhost:5173,http://127.0.0.1:5173".to_string()
        })
        .split(',')
        .map(str::trim)
        .filter(|origin| !origin.is_empty())
        .map(|origin| {
            origin.parse::<HeaderValue>().unwrap_or_else(|_| {
                panic!("Invalid CORS origin: {}", origin)
            })
        })
        .collect();

    CorsLayer::new()
        .allow_origin(origins)
        .allow_methods([
            Method::GET,
            Method::POST,
            Method::PUT,
            Method::PATCH,
            Method::DELETE,
        ])
        .allow_headers([AUTHORIZATION, CONTENT_TYPE])
        // Let the SPA read the refreshed token from login/refresh responses.
        .expose_headers([AUTHORIZATION])
}

// Builds the whole API router. Shared by `main` and the integration tests so
// tests exercise exactly the routes, middleware and auth guards that ship.
pub fn build_app(pool: PgPool) -> Router {
    let rate_limit_state = RateLimitState::new(100, 60);

    Router::new()
        .route("/", get(root))
        .route("/health", get(health))
        .merge(product_routes(pool.clone()))
        .merge(supplier_routes(pool.clone()))
        .merge(category_routes(pool.clone()))
        .merge(auth_routes(pool.clone()))
        .merge(stock_routes(pool.clone()))
        .merge(purchase_order_routes(pool.clone()))
        .merge(dashboard_routes(pool.clone()))
        .merge(inventory_routes(pool.clone()))
        .merge(sales_routes(pool.clone()))
        .merge(audit_routes(pool.clone()))
        .layer(cors_layer())
        .layer(axum_middleware::from_fn(rate_limit))
        .layer(axum::Extension(rate_limit_state))
}

pub async fn root() -> &'static str {
    "Welcome to Inventory Management API!"
}

pub async fn health() -> &'static str {
    "API is healthy!"
}
