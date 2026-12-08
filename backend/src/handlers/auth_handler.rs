use axum::{
    extract::State,
    http::StatusCode,
    Json,
};

use sqlx::PgPool;

use argon2::{
    password_hash::{phc::PasswordHash, PasswordHasher, PasswordVerifier},
    Argon2,
};

use serde::{Deserialize, Serialize};

use crate::errors::app_error::AppError;
use crate::models::user::{
    User,
    RegisterRequest,
    LoginRequest,
};
use crate::utils::{
    create_access_token,
    create_refresh_token,
    decode_token,
    TokenType,
};

#[derive(sqlx::FromRow)]
struct AuthUser {
    id: i64,
    password_hash: String,
    role: String,
}

#[derive(Debug, Serialize)]
pub struct LoginResponse {
    pub access_token: String,
    pub refresh_token: String,
    pub token_type: String,
}

#[derive(Debug, Deserialize)]
pub struct RefreshRequest {
    pub refresh_token: String,
}

pub async fn register(
    State(pool): State<PgPool>,
    Json(payload): Json<RegisterRequest>,
) -> Result<(StatusCode, Json<User>), AppError> {

    let name = payload.name.trim();
    let email = payload.email.trim().to_lowercase();

    if name.is_empty() || email.is_empty() {
        return Err(AppError::BadRequest(
            "Name and email are required".to_string()
        ));
    }

    if payload.password.len() < 8 {
        return Err(AppError::BadRequest(
            "Password must be at least 8 characters".to_string()
        ));
    }

    // Hash Password (Argon2 0.6 สร้าง Salt ให้โดยอัตโนมัติ)
    let password_hash = Argon2::default()
        .hash_password(payload.password.as_bytes())
        .map_err(|_| AppError::InternalServerError(
            "Password hashing failed".to_string()
        ))?
        .to_string();

    // บันทึก User
    let user = sqlx::query_as::<_, User>(
        "INSERT INTO users (name, email, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id, name, email, role"
    )
    .bind(name)
    .bind(email)
    .bind(password_hash)
    .fetch_one(&pool)
    .await
    .map_err(AppError::from_sqlx)?;

    Ok((StatusCode::CREATED, Json(user)))
}

pub async fn login(
    State(pool): State<PgPool>,
    Json(payload): Json<LoginRequest>,
) -> Result<Json<LoginResponse>, AppError> {

    let email = payload.email.trim().to_lowercase();

    // ค้นหา User จาก Email (ใช้ Runtime Query เพื่อความเข้ากันได้กับ Neon Connection Pooler)
    let user = sqlx::query_as::<_, AuthUser>(
        "SELECT id, password_hash, role
         FROM users
         WHERE email = $1"
    )
    .bind(&email)
    .fetch_optional(&pool)
    .await
    .map_err(AppError::from_sqlx)?;

    let user = user.ok_or_else(|| {
        AppError::BadRequest(
            "Invalid email or password".to_string()
        )
    })?;

    // ตรวจสอบ Password
    let parsed_hash = PasswordHash::new(&user.password_hash)
        .map_err(|_| AppError::InternalServerError(
            "Invalid password hash".to_string()
        ))?;

    Argon2::default()
        .verify_password(
            payload.password.as_bytes(),
            &parsed_hash
        )
        .map_err(|_| AppError::BadRequest(
            "Invalid email or password".to_string()
        ))?;

    let access_token = create_access_token(user.id, &user.role)?;
    let refresh_token = create_refresh_token(user.id, &user.role)?;

    Ok(Json(LoginResponse {
        access_token,
        refresh_token,
        token_type: "Bearer".to_string(),
    }))
}

// POST /api/auth/refresh
// ออก Access Token ใหม่จาก Refresh Token ที่ยังไม่หมดอายุ
pub async fn refresh(
    State(pool): State<PgPool>,
    Json(payload): Json<RefreshRequest>,
) -> Result<Json<LoginResponse>, AppError> {
    let claims = decode_token(&payload.refresh_token)?;

    if claims.token_type != TokenType::Refresh {
        return Err(AppError::BadRequest(
            "Refresh token required".to_string()
        ));
    }

    let user_id = claims.sub.parse::<i64>()
        .map_err(|_| AppError::BadRequest(
            "Invalid user ID in token".to_string()
        ))?;

    // อ่าน role ล่าสุดจาก DB เผื่อสิทธิ์เปลี่ยนหลัง token ออก
    let role = sqlx::query_scalar::<_, String>(
        "SELECT role FROM users WHERE id = $1"
    )
    .bind(user_id)
    .fetch_optional(&pool)
    .await
    .map_err(AppError::from_sqlx)?
    .ok_or_else(|| AppError::NotFound(
        "User not found".to_string()
    ))?;

    Ok(Json(LoginResponse {
        access_token: create_access_token(user_id, &role)?,
        refresh_token: create_refresh_token(user_id, &role)?,
        token_type: "Bearer".to_string(),
    }))
}
