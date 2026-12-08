use axum::{extract::State, Json};
use sqlx::PgPool;

use crate::{
    errors::app_error::AppError,
    models::dashboard::DashboardStatistics,
};

use crate::models::dashboard::{
    DashboardChartsResponse,
    StockMovementChartItem,
    PurchaseOrderStatusChartItem,
};

pub async fn get_dashboard_statistics(
    State(pool): State<PgPool>,
) -> Result<Json<DashboardStatistics>, AppError> {
    let statistics = sqlx::query_as::<_, DashboardStatistics>(
        "SELECT
            (
                SELECT COUNT(*)
                FROM products
            )::BIGINT AS total_products,

            (
                SELECT COUNT(*)
                FROM products
                WHERE stock = 0
            )::BIGINT AS out_of_stock_products,

            (
                SELECT COUNT(*)
                FROM products
                WHERE stock > 0 AND stock <= 10
            )::BIGINT AS low_stock_products,

            (
                SELECT COUNT(*)
                FROM suppliers
            )::BIGINT AS total_suppliers,

            (
                SELECT COUNT(*)
                FROM purchase_orders
            )::BIGINT AS total_purchase_orders,

            (
                SELECT COUNT(*)
                FROM purchase_orders
                WHERE status IN ('PENDING', 'PARTIAL')
            )::BIGINT AS pending_purchase_orders,

            COALESCE(
                (
                    SELECT SUM(stock * price)
                    FROM products
                ),
                0
            )::TEXT AS total_inventory_value,

            (
                SELECT COALESCE(SUM(ABS(quantity)), 0)
                FROM stock_movements
                WHERE movement_type = 'IN'
            )::BIGINT AS total_stock_in,

            (
                SELECT COALESCE(SUM(ABS(quantity)), 0)
                FROM stock_movements
                WHERE movement_type = 'OUT'
            )::BIGINT AS total_stock_out",
    )
    .fetch_one(&pool)
    .await
    .map_err(AppError::from_sqlx)?;

    Ok(Json(statistics))
}

pub async fn get_dashboard_charts(
    State(pool): State<PgPool>,
) -> Result<Json<DashboardChartsResponse>, AppError> {

    // 1. ดึงข้อมูล Stock Movement ย้อนหลัง 7 วัน
    let stock_movements =
        sqlx::query_as::<_, StockMovementChartItem>(
            "WITH date_series AS (
                SELECT generate_series(
                    CURRENT_DATE - INTERVAL '6 days',
                    CURRENT_DATE,
                    INTERVAL '1 day'
                )::DATE AS movement_date
            ),

            daily_movements AS (
                SELECT
                    created_at::DATE AS movement_date,

                    COALESCE(
                        SUM(
                            CASE
                                WHEN movement_type = 'IN'
                                THEN ABS(quantity)
                                ELSE 0
                            END
                        ),
                        0
                    )::BIGINT AS stock_in,

                    COALESCE(
                        SUM(
                            CASE
                                WHEN movement_type = 'OUT'
                                THEN ABS(quantity)
                                ELSE 0
                            END
                        ),
                        0
                    )::BIGINT AS stock_out

                FROM stock_movements

                WHERE created_at >= CURRENT_DATE - INTERVAL '6 days'
                  AND created_at < CURRENT_DATE + INTERVAL '1 day'

                GROUP BY created_at::DATE
            )

            SELECT
                TO_CHAR(ds.movement_date, 'YYYY-MM-DD') AS date,

                COALESCE(dm.stock_in, 0)::BIGINT AS stock_in,

                COALESCE(dm.stock_out, 0)::BIGINT AS stock_out

            FROM date_series ds

            LEFT JOIN daily_movements dm
                ON dm.movement_date = ds.movement_date

            ORDER BY ds.movement_date",
        )
        .fetch_all(&pool)
        .await
        .map_err(AppError::from_sqlx)?;

    // 2. สรุปจำนวน Purchase Order ตามสถานะ
    let purchase_order_status =
        sqlx::query_as::<_, PurchaseOrderStatusChartItem>(
            "SELECT
                statuses.status,
                COUNT(po.id)::BIGINT AS total

            FROM (
                SELECT 'PENDING' AS status
                UNION ALL
                SELECT 'PARTIAL'
                UNION ALL
                SELECT 'RECEIVED'
                UNION ALL
                SELECT 'CANCELLED'
            ) statuses

            LEFT JOIN purchase_orders po
                ON po.status = statuses.status

            GROUP BY statuses.status

            ORDER BY CASE statuses.status
                WHEN 'PENDING' THEN 1
                WHEN 'PARTIAL' THEN 2
                WHEN 'RECEIVED' THEN 3
                WHEN 'CANCELLED' THEN 4
                ELSE 5
            END",
        )
        .fetch_all(&pool)
        .await
         .map_err(AppError::from_sqlx)?;

    // 3. รวมข้อมูลสำหรับ Dashboard
    Ok(Json(DashboardChartsResponse {
        stock_movements,
        purchase_order_status,
    }))
}
