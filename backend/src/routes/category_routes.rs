use axum::{
    routing::get,
    Router,
};

use sqlx::PgPool;

use crate::handlers::category_handler::{
    get_categories,
    get_category_by_id,
    create_category,
    update_category,
    delete_category,
};

pub fn category_routes(pool: PgPool) -> Router {
    Router::new()
        .route(
            "/api/categories",
            get(get_categories).post(create_category)
        )
        .route(
            "/api/categories/{id}",
            get(get_category_by_id)
                .put(update_category)
                .delete(delete_category)
        )
        .with_state(pool)
}