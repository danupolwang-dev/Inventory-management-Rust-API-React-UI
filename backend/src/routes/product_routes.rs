use axum::{
    middleware,
    routing::{delete, get, post, put},
    Router,
};

use sqlx::PgPool;

use crate::handlers::product_handler::{
    create_product,
    delete_product,
    get_product_by_id,
    get_products,
    get_products_with_category,
    sell_product,
    update_product,
};
use crate::middleware::auth_middleware::auth_middleware;
use crate::middleware::role_middleware::{
    admin_only,
    product_manager,
};

pub fn product_routes(pool: PgPool) -> Router {
    let public_access = Router::new()
        .route("/api/products", get(get_products))
        .route("/api/products/{id}", get(get_product_by_id))
        .route("/api/products/{id}/sell", post(sell_product))
        .route("/api/products-with-category", get(get_products_with_category))
        .route_layer(middleware::from_fn(auth_middleware));

    let manage_products = Router::new()
        .route("/api/products", post(create_product))
        .route("/api/products/{id}", put(update_product))
        .route_layer(middleware::from_fn(product_manager))
        .route_layer(middleware::from_fn(auth_middleware));

    let delete_products = Router::new()
        .route("/api/products/{id}", delete(delete_product))
        .route_layer(middleware::from_fn(admin_only))
        .route_layer(middleware::from_fn(auth_middleware));

    Router::new()
        .merge(public_access)
        .merge(manage_products)
        .merge(delete_products)
        .with_state(pool)
}
