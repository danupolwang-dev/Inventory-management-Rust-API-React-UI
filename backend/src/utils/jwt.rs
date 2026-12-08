use serde::{Deserialize, Serialize};

use crate::errors::app_error::AppError;

// Access tokens live one hour; refresh tokens live thirty days.
pub const ACCESS_TOKEN_TTL_SECS: u64 = 60 * 60;
pub const REFRESH_TOKEN_TTL_SECS: u64 = 60 * 60 * 24 * 30;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum TokenType {
    Access,
    Refresh,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TokenClaims {
    pub sub: String,
    pub role: String,
    pub exp: usize,
    pub token_type: TokenType,
}

fn jwt_secret() -> Result<String, AppError> {
    std::env::var("JWT_SECRET").map_err(|_| {
        AppError::InternalServerError("JWT_SECRET is not configured".to_string())
    })
}

fn expires_in(ttl_secs: u64) -> Result<usize, AppError> {
    Ok(std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map_err(|_| {
            AppError::InternalServerError("System time error".to_string())
        })?
        .as_secs() as usize
        + ttl_secs as usize)
}

fn encode(
    user_id: i64,
    role: &str,
    token_type: TokenType,
    ttl_secs: u64,
) -> Result<String, AppError> {
    let secret = jwt_secret()?;

    let claims = TokenClaims {
        sub: user_id.to_string(),
        role: role.to_string(),
        exp: expires_in(ttl_secs)?,
        token_type,
    };

    let key = jsonwebtoken::EncodingKey::from_secret(secret.as_bytes())
        .map_err(|_| {
            AppError::InternalServerError("Invalid JWT secret".to_string())
        })?;

    jsonwebtoken::encode(&jsonwebtoken::Header::default(), &claims, &key)
        .map_err(|_| {
            AppError::InternalServerError("Token generation failed".to_string())
        })
}

pub fn create_access_token(user_id: i64, role: &str) -> Result<String, AppError> {
    encode(user_id, role, TokenType::Access, ACCESS_TOKEN_TTL_SECS)
}

pub fn create_refresh_token(user_id: i64, role: &str) -> Result<String, AppError> {
    encode(user_id, role, TokenType::Refresh, REFRESH_TOKEN_TTL_SECS)
}

pub fn decode_token(token: &str) -> Result<TokenClaims, AppError> {
    let secret = jwt_secret()?;

    let key = jsonwebtoken::DecodingKey::from_secret(secret.as_bytes())
        .map_err(|_| {
            AppError::InternalServerError("Invalid JWT secret".to_string())
        })?;

    jsonwebtoken::decode::<TokenClaims>(
        token,
        &key,
        &jsonwebtoken::Validation::default(),
    )
    .map(|data| data.claims)
    .map_err(|_| AppError::Unauthorized("Invalid or expired token".to_string()))
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::Mutex;

    // The tests share the process-wide JWT_SECRET env var, so they must not
    // run in parallel. Each test holds this lock for its whole body.
    static ENV_LOCK: Mutex<()> = Mutex::new(());

    fn setup() -> std::sync::MutexGuard<'static, ()> {
        let guard = ENV_LOCK.lock().unwrap_or_else(|e| e.into_inner());

        // SAFETY: guarded by ENV_LOCK, single writer at a time.
        unsafe {
            std::env::set_var("JWT_SECRET", "test-secret-value-for-unit-tests");
        }

        guard
    }

    #[test]
    fn access_token_round_trips() {
        let _guard = setup();

        let token = create_access_token(42, "ADMIN").unwrap();
        let claims = decode_token(&token).unwrap();

        assert_eq!(claims.sub, "42");
        assert_eq!(claims.role, "ADMIN");
        assert_eq!(claims.token_type, TokenType::Access);
    }

    #[test]
    fn refresh_token_is_marked_as_refresh() {
        let _guard = setup();

        let token = create_refresh_token(7, "WAREHOUSE").unwrap();
        let claims = decode_token(&token).unwrap();

        assert_eq!(claims.token_type, TokenType::Refresh);
        assert_eq!(claims.role, "WAREHOUSE");
    }

    #[test]
    fn refresh_outlives_access() {
        let _guard = setup();

        let access = decode_token(&create_access_token(1, "MANAGER").unwrap())
            .unwrap();
        let refresh = decode_token(&create_refresh_token(1, "MANAGER").unwrap())
            .unwrap();

        assert!(refresh.exp > access.exp);
    }

    #[test]
    fn garbage_token_is_rejected() {
        let _guard = setup();

        assert!(decode_token("not.a.jwt").is_err());
    }

    #[test]
    fn token_signed_with_another_secret_is_rejected() {
        let _guard = setup();

        let token = create_access_token(1, "ADMIN").unwrap();

        // SAFETY: guarded by ENV_LOCK.
        unsafe {
            std::env::set_var("JWT_SECRET", "a-completely-different-secret");
        }

        let result = decode_token(&token);

        // Restore for the remaining tests.
        unsafe {
            std::env::set_var("JWT_SECRET", "test-secret-value-for-unit-tests");
        }

        assert!(result.is_err());
    }
}
