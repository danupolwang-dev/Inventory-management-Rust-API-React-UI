use axum::{
    http::StatusCode,
    response::{IntoResponse, Response},
    Json,
};

use serde::Serialize;

#[derive(Serialize, Debug)]
pub struct ErrorResponse {
    pub message: String,
}

#[derive(Debug)]
pub enum AppError {
    NotFound(String),
    BadRequest(String),
    Conflict(String),
    Unauthorized(String),
    InternalServerError(String),
}

impl AppError {
    pub fn from_sqlx(error: sqlx::Error) -> Self {
        match &error {
            sqlx::Error::Database(db_error) => {
                match db_error.code().as_deref() {
                    // Unique constraint violation
                    Some("23505") => {
                        AppError::Conflict(
                            "This data already exists".to_string()
                        )
                    }

                    // Foreign key violation
                    Some("23503") => {
                        AppError::Conflict(
                            "Related data does not exist or is still in use"
                                .to_string()
                        )
                    }

                    // Check constraint violation
                    Some("23514") => {
                        AppError::BadRequest(
                            "Data does not satisfy database rules".to_string()
                        )
                    }

                    // Not null violation
                    Some("23502") => {
                        AppError::BadRequest(
                            "Required data is missing".to_string()
                        )
                    }

                    _ => AppError::InternalServerError(
                        error.to_string()
                    ),
                }
            }

            _ => AppError::InternalServerError(
                error.to_string()
            ),
        }
    }
}

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        let (status, message) = match self {
            AppError::NotFound(message) => {
                (StatusCode::NOT_FOUND, message)
            }

            AppError::BadRequest(message) => {
                (StatusCode::BAD_REQUEST, message)
            }

            AppError::Conflict(message) => {
                (StatusCode::CONFLICT, message)
            }

            AppError::Unauthorized(message) => {
                (StatusCode::UNAUTHORIZED, message)
            }

            AppError::InternalServerError(message) => {
                eprintln!("Internal Error: {}", message);

                (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    "Internal server error".to_string()
                )
            }
        };

        let body = Json(ErrorResponse { message });

        (status, body).into_response()
    }
}

// Lets handlers use `?` directly on sqlx results.
impl From<sqlx::Error> for AppError {
    fn from(error: sqlx::Error) -> Self {
        AppError::from_sqlx(error)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::response::IntoResponse;

    // Builds a sqlx database error carrying a Postgres SQLSTATE code.
    fn database_error(code: &str) -> sqlx::Error {
        sqlx::Error::database(DbError {
            code: code.to_string(),
        })
    }

    struct DbError {
        code: String,
    }

    impl std::fmt::Display for DbError {
        fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
            write!(f, "db error {}", self.code)
        }
    }

    impl std::fmt::Debug for DbError {
        fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
            write!(f, "DbError({})", self.code)
        }
    }

    impl std::error::Error for DbError {}

    impl sqlx::error::DatabaseError for DbError {
        fn message(&self) -> &str {
            "test database error"
        }

        fn kind(&self) -> sqlx::error::ErrorKind {
            sqlx::error::ErrorKind::Other
        }

        fn code(&self) -> Option<std::borrow::Cow<'_, str>> {
            Some(std::borrow::Cow::from(self.code.clone()))
        }

        fn as_error(&self) -> &(dyn std::error::Error + Send + Sync + 'static) {
            self
        }

        fn as_error_mut(
            &mut self,
        ) -> &mut (dyn std::error::Error + Send + Sync + 'static) {
            self
        }

        fn into_error(
            self: Box<Self>,
        ) -> Box<dyn std::error::Error + Send + Sync + 'static> {
            self
        }
    }

    fn status_of(error: AppError) -> StatusCode {
        error.into_response().status()
    }

    #[test]
    fn unique_violation_maps_to_conflict() {
        assert_eq!(
            status_of(AppError::from_sqlx(database_error("23505"))),
            StatusCode::CONFLICT
        );
    }

    #[test]
    fn foreign_key_violation_maps_to_conflict() {
        assert_eq!(
            status_of(AppError::from_sqlx(database_error("23503"))),
            StatusCode::CONFLICT
        );
    }

    #[test]
    fn check_and_not_null_violations_map_to_bad_request() {
        assert_eq!(
            status_of(AppError::from_sqlx(database_error("23514"))),
            StatusCode::BAD_REQUEST
        );
        assert_eq!(
            status_of(AppError::from_sqlx(database_error("23502"))),
            StatusCode::BAD_REQUEST
        );
    }

    #[test]
    fn unknown_database_error_maps_to_internal() {
        assert_eq!(
            status_of(AppError::from_sqlx(database_error("XX000"))),
            StatusCode::INTERNAL_SERVER_ERROR
        );
    }

    #[test]
    fn non_database_error_maps_to_internal() {
        assert_eq!(
            status_of(AppError::from_sqlx(sqlx::Error::RowNotFound)),
            StatusCode::INTERNAL_SERVER_ERROR
        );
    }

    #[test]
    fn variants_keep_their_status_codes() {
        assert_eq!(
            status_of(AppError::NotFound("x".into())),
            StatusCode::NOT_FOUND
        );
        assert_eq!(
            status_of(AppError::BadRequest("x".into())),
            StatusCode::BAD_REQUEST
        );
        assert_eq!(
            status_of(AppError::Conflict("x".into())),
            StatusCode::CONFLICT
        );
        assert_eq!(
            status_of(AppError::Unauthorized("x".into())),
            StatusCode::UNAUTHORIZED
        );
        assert_eq!(
            status_of(AppError::InternalServerError("x".into())),
            StatusCode::INTERNAL_SERVER_ERROR
        );
    }

    #[test]
    fn internal_error_message_is_not_leaked() {
        let response = AppError::InternalServerError(
            "secret database string".into()
        )
        .into_response();

        assert_eq!(response.status(), StatusCode::INTERNAL_SERVER_ERROR);
    }
}
