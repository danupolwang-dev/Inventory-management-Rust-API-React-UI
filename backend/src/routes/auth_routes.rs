use axum::{
    routing::post,
    Router,
};

use sqlx::PgPool;

use crate::handlers::auth_handler::{
    register,
    login,
    refresh,
};

pub fn auth_routes(pool: PgPool) -> Router {
    Router::new()
        .route("/api/auth/register", post(register))
        .route("/api/auth/login", post(login))
        .route("/api/auth/refresh", post(refresh))
        .with_state(pool)
}
