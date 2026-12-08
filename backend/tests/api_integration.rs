//! Integration tests that run the real Axum router against a real Postgres.
//!
//! They are opt-in: set TEST_DATABASE_URL to a *throwaway* database and run
//! `cargo test`. Without it every test here is skipped, so `cargo test` on a
//! machine with no test database stays green.
//!
//! ```bash
//! docker run --rm -d -p 5433:5432 \
//!   -e POSTGRES_USER=test -e POSTGRES_PASSWORD=test -e POSTGRES_DB=inventory_test \
//!   postgres:17
//! TEST_DATABASE_URL=postgres://test:test@127.0.0.1:5433/inventory_test cargo test
//! ```
//!
//! The test database must already have the app's schema (tables, role column
//! defaults, etc.) because the project ships no migrations.

use std::sync::Once;

use axum::{
    body::Body,
    http::{Request, StatusCode},
    Router,
};
use backend::app::build_app;
use http_body_util::BodyExt;
use serde_json::{json, Value};
use sqlx::PgPool;
use tower::ServiceExt;

static INIT_ENV: Once = Once::new();

fn test_database_url() -> Option<String> {
    dotenvy::dotenv().ok();
    std::env::var("TEST_DATABASE_URL").ok()
}

fn init_env() {
    INIT_ENV.call_once(|| {
        // SAFETY: called once, before any test body runs a JWT helper.
        unsafe {
            std::env::set_var(
                "JWT_SECRET",
                "integration-test-secret-value-please-change",
            );
        }
    });
}

async fn setup_pool() -> PgPool {
    init_env();

    let url = test_database_url().expect("TEST_DATABASE_URL checked by caller");

    let pool = PgPool::connect(&url)
        .await
        .expect("connect to TEST_DATABASE_URL");

    // Cheap readiness probe: the schema must already exist.
    sqlx::query("SELECT 1 FROM users LIMIT 1")
        .execute(&pool)
        .await
        .expect("test database must have the app schema (users table)");

    pool
}

fn app_router(pool: PgPool) -> Router {
    build_app(pool)
}

async fn send(
    router: Router,
    request: Request<Body>,
) -> (StatusCode, Value) {
    let response = router.oneshot(request).await.unwrap();
    let status = response.status();
    let bytes = response.into_body().collect().await.unwrap().to_bytes();

    let body = if bytes.is_empty() {
        Value::Null
    } else {
        serde_json::from_slice(&bytes).unwrap_or(Value::Null)
    };

    (status, body)
}

fn json_request(
    method: &str,
    path: &str,
    bearer: Option<&str>,
    body: Option<Value>,
) -> Request<Body> {
    let mut builder = Request::builder()
        .method(method)
        .uri(path)
        .header("content-type", "application/json");

    if let Some(token) = bearer {
        builder = builder.header("authorization", format!("Bearer {}", token));
    }

    let payload = body.map(|value| value.to_string()).unwrap_or_default();

    builder.body(Body::from(payload)).unwrap()
}

// Skipped automatically when no test database is configured.
macro_rules! requires_db {
    () => {
        if test_database_url().is_none() {
            eprintln!("skipping: TEST_DATABASE_URL is not set");
            return;
        }
    };
}

#[tokio::test]
async fn health_endpoint_responds() {
    requires_db!();

    let (status, _) = send(
        app_router(setup_pool().await),
        Request::builder()
            .uri("/health")
            .body(Body::empty())
            .unwrap(),
    )
    .await;

    assert_eq!(status, StatusCode::OK);
}

#[tokio::test]
async fn protected_route_without_token_is_unauthorized() {
    requires_db!();

    let (status, _) = send(
        app_router(setup_pool().await),
        json_request("GET", "/api/products", None, None),
    )
    .await;

    assert_eq!(status, StatusCode::UNAUTHORIZED);
}

#[tokio::test]
async fn protected_route_with_garbage_token_is_unauthorized() {
    requires_db!();

    let (status, _) = send(
        app_router(setup_pool().await),
        json_request("GET", "/api/products", Some("not.a.jwt"), None),
    )
    .await;

    assert_eq!(status, StatusCode::UNAUTHORIZED);
}

// End-to-end: register -> login -> refresh -> use the new access token.
#[tokio::test]
async fn auth_flow_register_login_refresh() {
    requires_db!();

    let pool = setup_pool().await;
    let email = format!("itest-{}@example.com", uuid_like());
    let password = "password123";

    // 1. register
    let (status, body) = send(
        app_router(pool.clone()),
        json_request(
            "POST",
            "/api/auth/register",
            None,
            Some(json!({ "name": "ITest User", "email": email, "password": password })),
        ),
    )
    .await;

    assert_eq!(status, StatusCode::CREATED, "register: {body}");

    // 2. login
    let (status, body) = send(
        app_router(pool.clone()),
        json_request(
            "POST",
            "/api/auth/login",
            None,
            Some(json!({ "email": email, "password": password })),
        ),
    )
    .await;

    assert_eq!(status, StatusCode::OK, "login: {body}");

    let access = body["access_token"].as_str().unwrap().to_string();
    let refresh = body["refresh_token"].as_str().unwrap().to_string();

    // 3. the access token works on a protected route
    let (status, _) = send(
        app_router(pool.clone()),
        json_request("GET", "/api/products", Some(&access), None),
    )
    .await;

    assert_eq!(status, StatusCode::OK);

    // 4. refresh issues a new token pair
    let (status, body) = send(
        app_router(pool.clone()),
        json_request(
            "POST",
            "/api/auth/refresh",
            None,
            Some(json!({ "refresh_token": refresh })),
        ),
    )
    .await;

    assert_eq!(status, StatusCode::OK, "refresh: {body}");

    let new_access = body["access_token"].as_str().unwrap().to_string();

    // 5. the refreshed access token also works
    let (status, _) = send(
        app_router(pool.clone()),
        json_request("GET", "/api/products", Some(&new_access), None),
    )
    .await;

    assert_eq!(status, StatusCode::OK);

    // 6. an access token is not accepted where a refresh token is required
    let (status, _) = send(
        app_router(pool.clone()),
        json_request(
            "POST",
            "/api/auth/refresh",
            None,
            Some(json!({ "refresh_token": new_access })),
        ),
    )
    .await;

    assert_eq!(status, StatusCode::BAD_REQUEST);

    // Cleanup
    sqlx::query("DELETE FROM users WHERE email = $1")
        .bind(&email)
        .execute(&pool)
        .await
        .ok();
}

#[tokio::test]
async fn login_with_wrong_password_is_rejected() {
    requires_db!();

    let pool = setup_pool().await;
    let email = format!("itest-{}@example.com", uuid_like());

    send(
        app_router(pool.clone()),
        json_request(
            "POST",
            "/api/auth/register",
            None,
            Some(json!({ "name": "ITest", "email": email, "password": "password123" })),
        ),
    )
    .await;

    let (status, _) = send(
        app_router(pool.clone()),
        json_request(
            "POST",
            "/api/auth/login",
            None,
            Some(json!({ "email": email, "password": "wrong-password" })),
        ),
    )
    .await;

    assert_eq!(status, StatusCode::BAD_REQUEST);

    sqlx::query("DELETE FROM users WHERE email = $1")
        .bind(&email)
        .execute(&pool)
        .await
        .ok();
}

// Small unique suffix without pulling in the uuid crate.
fn uuid_like() -> String {
    let nanos = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_nanos();

    format!("{}-{}", std::process::id(), nanos)
}

