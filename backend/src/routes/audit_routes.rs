use axum::{
    middleware,
    routing::get,
    Router,
};
use sqlx::PgPool;

use crate::{
    handlers::audit_handler::{
        create_audit_log,
        get_audit_logs,
    },
    middleware::{
        auth_middleware::auth_middleware,
        role_middleware::admin_only,
    },
};

pub fn audit_routes(pool: PgPool) -> Router {
    Router::new()
        .route(
            "/api/audit-logs",
            get(get_audit_logs).post(create_audit_log)
        )
        .route_layer(middleware::from_fn(admin_only))
        .route_layer(middleware::from_fn(auth_middleware))
        .with_state(pool)
}
