use axum::{
    extract::Request,
    http::StatusCode,
    middleware::Next,
    response::Response,
};

use crate::models::auth::Claims;

pub async fn admin_only(
    request: Request,
    next: Next,
) -> Result<Response, StatusCode> {

    let claims = request
        .extensions()
        .get::<Claims>()
        .ok_or(StatusCode::UNAUTHORIZED)?;

    if claims.role != "ADMIN" {
        return Err(StatusCode::FORBIDDEN);
    }

    Ok(next.run(request).await)
}

pub async fn product_manager(
    request: Request,
    next: Next,
) -> Result<Response, StatusCode> {

    let claims = request
        .extensions()
        .get::<Claims>()
        .ok_or(StatusCode::UNAUTHORIZED)?;

    let allowed = ["ADMIN", "MANAGER", "WAREHOUSE"];

    if !allowed.contains(&claims.role.as_str()) {
        return Err(StatusCode::FORBIDDEN);
    }

    Ok(next.run(request).await)
}
