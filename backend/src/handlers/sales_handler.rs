use axum::{
    extract::{Query, State},
    Json,
};
use sqlx::PgPool;

use crate::{
    errors::app_error::AppError,
    models::sales_report::{
        SalesReportQuery,
        SalesSummary,
        DailySalesItem,
        SalesItem,
        SalesReportResponse,
    },
};

pub async fn get_sales_report(
    State(pool): State<PgPool>,
    Query(params): Query<SalesReportQuery>,
) -> Result<Json<SalesReportResponse>, AppError> {

    let page = params.page.unwrap_or(1);
    let limit = params.limit.unwrap_or(10);

    if page < 1 || limit < 1 || limit > 100 {
        return Err(AppError::BadRequest(
            "Page must be >= 1 and limit must be between 1 and 100".to_string()
        ));
    }

    // ตรวจสอบรูปแบบวันที่ YYYY-MM-DD
    for date in [&params.from_date, &params.to_date].into_iter().flatten() {
        let valid_format = date.len() == 10
            && date.as_bytes()[4] == b'-'
            && date.as_bytes()[7] == b'-';

        if !valid_format {
            return Err(AppError::BadRequest(
                "Date must use YYYY-MM-DD format".to_string()
            ));
        }
    }

    if let (Some(from), Some(to)) = (&params.from_date, &params.to_date) {
        if from > to {
            return Err(AppError::BadRequest(
                "from_date must not be later than to_date".to_string()
            ));
        }
    }

    let offset = (page - 1) * limit;

    // 1. Sales Summary
    let summary = sqlx::query_as::<_, SalesSummary>(
        r#"
        SELECT
            COUNT(*)::BIGINT AS total_sales,
            COALESCE(SUM(quantity), 0)::BIGINT AS total_quantity,
            COALESCE(SUM(total_price), 0)::TEXT AS total_revenue
        FROM sales
        WHERE
            ($1::DATE IS NULL OR created_at >= $1::DATE)
            AND
            ($2::DATE IS NULL OR created_at < ($2::DATE + INTERVAL '1 day'))
        "#
    )
    .bind(&params.from_date)
    .bind(&params.to_date)
    .fetch_one(&pool)
    .await?;

    // 2. Daily Sales
    let daily_sales = sqlx::query_as::<_, DailySalesItem>(
        r#"
        SELECT
            created_at::DATE::TEXT AS date,
            COUNT(*)::BIGINT AS total_orders,
            SUM(quantity)::BIGINT AS total_quantity,
            SUM(total_price)::TEXT AS total_revenue
        FROM sales
        WHERE
            ($1::DATE IS NULL OR created_at >= $1::DATE)
            AND
            ($2::DATE IS NULL OR created_at < ($2::DATE + INTERVAL '1 day'))
        GROUP BY created_at::DATE
        ORDER BY created_at::DATE DESC
        "#
    )
    .bind(&params.from_date)
    .bind(&params.to_date)
    .fetch_all(&pool)
    .await?;

    // 3. Count Sales
    let total = sqlx::query_scalar::<_, i64>(
        r#"
        SELECT COUNT(*)::BIGINT
        FROM sales
        WHERE
            ($1::DATE IS NULL OR created_at >= $1::DATE)
            AND
            ($2::DATE IS NULL OR created_at < ($2::DATE + INTERVAL '1 day'))
        "#
    )
    .bind(&params.from_date)
    .bind(&params.to_date)
    .fetch_one(&pool)
    .await?;

    // 4. Sales Details
    let data = sqlx::query_as::<_, SalesItem>(
        r#"
        SELECT
            s.id AS sale_id,
            s.product_id,
            p.name AS product_name,
            s.quantity,
            s.total_price::TEXT AS total_price,
            s.created_at::TEXT AS created_at
        FROM sales s
        INNER JOIN products p
            ON s.product_id = p.id
        WHERE
            ($1::DATE IS NULL OR s.created_at >= $1::DATE)
            AND
            ($2::DATE IS NULL OR s.created_at < ($2::DATE + INTERVAL '1 day'))
        ORDER BY s.created_at DESC
        LIMIT $3 OFFSET $4
        "#
    )
    .bind(&params.from_date)
    .bind(&params.to_date)
    .bind(limit)
    .bind(offset)
    .fetch_all(&pool)
    .await?;

    let total_pages = (total + limit - 1) / limit;

    Ok(Json(SalesReportResponse {
        summary,
        daily_sales,
        page,
        limit,
        total,
        total_pages,
        data,
    }))
}