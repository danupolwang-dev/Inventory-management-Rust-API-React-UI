use axum::{
    middleware,
    routing::get,
    Router,
};

use sqlx::PgPool;

use crate::{
    middleware::auth_middleware::auth_middleware,
};

use crate::handlers::dashboard_handler::{
    get_dashboard_statistics,
    get_dashboard_charts,
};

pub fn dashboard_routes(pool: PgPool) -> Router {
    Router::new()
        .route(
            "/api/dashboard/statistics",
            get(get_dashboard_statistics),
        )
        .route(
            "/api/dashboard/charts",
            get(get_dashboard_charts),
        )
        .route_layer(middleware::from_fn(auth_middleware))
        .with_state(pool)
}
