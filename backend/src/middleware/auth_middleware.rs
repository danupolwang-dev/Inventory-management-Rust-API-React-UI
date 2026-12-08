use axum::{
    extract::Request,
    http::{header::AUTHORIZATION, StatusCode},
    middleware::Next,
    response::Response,
};

use crate::models::auth::Claims;

pub async fn auth_middleware(
    mut request: Request,
    next: Next,
) -> Result<Response, StatusCode> {

    // 1. อ่าน Authorization Header
    let auth_header = request
        .headers()
        .get(AUTHORIZATION)
        .and_then(|value| value.to_str().ok())
        .ok_or(StatusCode::UNAUTHORIZED)?;

    // 2. ตรวจสอบ Bearer Token
    let token = auth_header
        .strip_prefix("Bearer ")
        .ok_or(StatusCode::UNAUTHORIZED)?;

    // 3. อ่าน JWT Secret
    let secret = std::env::var("JWT_SECRET")
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    // 4. ตรวจสอบ Token
    let key = jsonwebtoken::DecodingKey::from_secret(secret.as_bytes())
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

    let token_data = jsonwebtoken::decode::<Claims>(
        token,
        &key,
        &jsonwebtoken::Validation::default(),
    )
    .map_err(|_| StatusCode::UNAUTHORIZED)?;

    // 5. ส่งข้อมูล User ไปยัง Handler
    request.extensions_mut().insert(token_data.claims);

    // 6. อนุญาตให้ Request ทำงานต่อ
    Ok(next.run(request).await)
}