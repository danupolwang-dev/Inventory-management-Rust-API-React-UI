use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};

use sqlx::PgPool;

use crate::errors::app_error::AppError;
use crate::models::category::{
    Category,
    CreateCategory,
    UpdateCategory,
};

pub async fn get_categories(
    State(pool): State<PgPool>,
) -> Result<Json<Vec<Category>>, AppError> {

    let categories = sqlx::query_as::<_, Category>(
        "SELECT id, name
         FROM categories
         ORDER BY id"
    )
    .fetch_all(&pool)
    .await
    .map_err(AppError::from_sqlx)?;

    Ok(Json(categories))
}

pub async fn get_category_by_id(
    State(pool): State<PgPool>,
    Path(id): Path<i64>,
) -> Result<Json<Category>, AppError> {

    let category = sqlx::query_as::<_, Category>(
        "SELECT id, name
         FROM categories
         WHERE id = $1"
    )
    .bind(id)
    .fetch_optional(&pool)
    .await
    .map_err(AppError::from_sqlx)?;

    let category = category.ok_or_else(|| {
        AppError::NotFound("Category not found".to_string())
    })?;

    Ok(Json(category))
}

pub async fn create_category(
    State(pool): State<PgPool>,
    Json(payload): Json<CreateCategory>,
) -> Result<(StatusCode, Json<Category>), AppError> {

    let name = payload.name.trim();

    if name.is_empty() {
        return Err(AppError::BadRequest(
            "Category name is required".to_string()
        ));
    }

    let category = sqlx::query_as::<_, Category>(
        "INSERT INTO categories (name)
         VALUES ($1)
         RETURNING id, name"
    )
    .bind(name)
    .fetch_one(&pool)
    .await
    .map_err(AppError::from_sqlx)?;

    Ok((StatusCode::CREATED, Json(category)))
}

pub async fn update_category(
    State(pool): State<PgPool>,
    Path(id): Path<i64>,
    Json(payload): Json<UpdateCategory>,
) -> Result<Json<Category>, AppError> {

    let name = payload.name.trim();

    if name.is_empty() {
        return Err(AppError::BadRequest(
            "Category name is required".to_string()
        ));
    }

    let category = sqlx::query_as::<_, Category>(
        "UPDATE categories
         SET name = $1
         WHERE id = $2
         RETURNING id, name"
    )
    .bind(name)
    .bind(id)
    .fetch_optional(&pool)
    .await
    .map_err(AppError::from_sqlx)?;

    let category = category.ok_or_else(|| {
        AppError::NotFound("Category not found".to_string())
    })?;

    Ok(Json(category))
}

pub async fn delete_category(
    State(pool): State<PgPool>,
    Path(id): Path<i64>,
) -> Result<StatusCode, AppError> {

    let result = sqlx::query(
        "DELETE FROM categories
         WHERE id = $1"
    )
    .bind(id)
    .execute(&pool)
    .await
    .map_err(AppError::from_sqlx)?;

    if result.rows_affected() == 0 {
        return Err(AppError::NotFound(
            "Category not found".to_string()
        ));
    }

    Ok(StatusCode::NO_CONTENT)
}