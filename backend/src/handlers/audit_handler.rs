use axum::{
    extract::{Query, State},
    Extension,
    Json,
};
use sqlx::PgPool;

use crate::{
    errors::app_error::AppError,
    models::{
        audit_log::{
            AuditLog,
            AuditLogQuery,
            AuditLogResponse,
            CreateAuditLog,
        },
        auth::Claims,
    },
};

pub async fn create_audit_log(
    State(pool): State<PgPool>,
    Extension(claims): Extension<Claims>,
    Json(payload): Json<CreateAuditLog>,
) -> Result<Json<AuditLog>, AppError> {

    let user_id = claims.sub.parse::<i64>()
        .map_err(|_| AppError::BadRequest(
            "Invalid user ID".to_string()
        ))?;

    let action = payload.action.to_uppercase();
    let entity_type = payload.entity_type.to_uppercase();

    if !["CREATE", "UPDATE", "DELETE", "ADJUSTMENT", "RECEIVE"]
        .contains(&action.as_str())
    {
        return Err(AppError::BadRequest(
            "Invalid audit action".to_string()
        ));
    }

    if entity_type.trim().is_empty() || entity_type.len() > 50 {
        return Err(AppError::BadRequest(
            "Invalid entity type".to_string()
        ));
    }

    let log = sqlx::query_as::<_, AuditLog>(
        r#"
        INSERT INTO audit_logs (
            user_id,
            action,
            entity_type,
            entity_id,
            description,
            old_values,
            new_values
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING
            id,
            user_id,
            action,
            entity_type,
            entity_id,
            description,
            old_values,
            new_values,
            created_at::TEXT AS created_at
        "#
    )
    .bind(user_id)
    .bind(action)
    .bind(entity_type)
    .bind(payload.entity_id)
    .bind(payload.description)
    .bind(payload.old_values)
    .bind(payload.new_values)
    .fetch_one(&pool)
    .await?;

    Ok(Json(log))
}

pub async fn get_audit_logs(
    State(pool): State<PgPool>,
    Query(params): Query<AuditLogQuery>,
) -> Result<Json<AuditLogResponse>, AppError> {

    let page = params.page.unwrap_or(1);
    let limit = params.limit.unwrap_or(10);

    if page < 1 || limit < 1 || limit > 100 {
        return Err(AppError::BadRequest(
            "Invalid pagination parameters".to_string()
        ));
    }

    let offset = (page - 1) * limit;

    let total = sqlx::query_scalar::<_, i64>(
        r#"
        SELECT COUNT(*)::BIGINT
        FROM audit_logs
        WHERE
            ($1::BIGINT IS NULL OR user_id = $1)
            AND ($2::TEXT IS NULL OR action = $2)
            AND ($3::TEXT IS NULL OR entity_type = $3)
        "#
    )
    .bind(params.user_id)
    .bind(params.action.as_deref().map(str::to_uppercase))
    .bind(params.entity_type.as_deref().map(str::to_uppercase))
    .fetch_one(&pool)
    .await?;

    let data = sqlx::query_as::<_, AuditLog>(
        r#"
        SELECT
            id,
            user_id,
            action,
            entity_type,
            entity_id,
            description,
            old_values,
            new_values,
            created_at::TEXT AS created_at
        FROM audit_logs
        WHERE
            ($1::BIGINT IS NULL OR user_id = $1)
            AND ($2::TEXT IS NULL OR action = $2)
            AND ($3::TEXT IS NULL OR entity_type = $3)
        ORDER BY created_at DESC, id DESC
        LIMIT $4 OFFSET $5
        "#
    )
    .bind(params.user_id)
    .bind(params.action.as_deref().map(str::to_uppercase))
    .bind(params.entity_type.as_deref().map(str::to_uppercase))
    .bind(limit)
    .bind(offset)
    .fetch_all(&pool)
    .await?;

    let total_pages = (total + limit - 1) / limit;

    Ok(Json(AuditLogResponse {
        page,
        limit,
        total,
        total_pages,
        data,
    }))
}