use axum::{
    routing::get,
    Router,
};

use sqlx::PgPool;

use crate::handlers::supplier_handler::{
    get_suppliers,
    get_supplier_by_id,
    create_supplier,
    update_supplier,
    delete_supplier,
    get_supplier_performance,
    get_supplier_ranking,
};

pub fn supplier_routes(pool: PgPool) -> Router {
    Router::new()
        .route(
            "/api/suppliers",
            get(get_suppliers).post(create_supplier)
        )
        .route(
            "/api/suppliers/{id}",
            get(get_supplier_by_id)
                .put(update_supplier)
                .delete(delete_supplier)
        )
        .route(
            "/api/suppliers/{id}/performance",
            get(get_supplier_performance),
        )
        .route(
            "/api/suppliers/ranking",
            get(get_supplier_ranking),
        )
        .with_state(pool)
}