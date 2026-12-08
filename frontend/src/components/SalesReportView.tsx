import type { SalesReportResponse } from "../types/salesReport";

import { formatCurrency, formatNumber } from "../utils/format";
import { useI18n } from "../i18n/useI18n";

interface SalesReportViewProps {
  report: SalesReportResponse | null;
  fromDate: string;
  toDate: string;
  loading: boolean;
  onFromDateChange: (value: string) => void;
  onToDateChange: (value: string) => void;
  onApply: () => void;
  onClear: () => void;
  onPageChange: (page: number) => void;
}

function SalesReportView({
  report,
  fromDate,
  toDate,
  loading,
  onFromDateChange,
  onToDateChange,
  onApply,
  onClear,
  onPageChange,
}: SalesReportViewProps) {
  const { t } = useI18n();

  const maxDailyRevenue = Math.max(
    1,
    ...(report?.daily_sales.map((item) => Number(item.total_revenue)) ?? [])
  );

  return (
    <>
      <div className="inventory-filter">
        <label htmlFor="sales-from">{t("from")}</label>
        <input
          id="sales-from"
          type="date"
          value={fromDate}
          onChange={(e) => onFromDateChange(e.target.value)}
        />

        <label htmlFor="sales-to">{t("to")}</label>
        <input
          id="sales-to"
          type="date"
          value={toDate}
          onChange={(e) => onToDateChange(e.target.value)}
        />

        <button className="secondary-button" onClick={onApply}>
          {t("apply")}
        </button>

        <button className="secondary-button" onClick={onClear}>
          {t("clear")}
        </button>
      </div>

      {loading && <p>{t("loading")}</p>}

      {report && (
        <>
          <div className="inventory-summary-grid">
            <div className="inventory-summary-card">
              <span>{t("totalSales")}</span>
              <strong>{formatNumber(report.summary.total_sales)}</strong>
            </div>

            <div className="inventory-summary-card">
              <span>{t("totalQuantity")}</span>
              <strong>{formatNumber(report.summary.total_quantity)}</strong>
            </div>

            <div className="inventory-summary-card">
              <span>{t("totalRevenue")}</span>
              <strong>{formatCurrency(report.summary.total_revenue)}</strong>
            </div>
          </div>

          {report.daily_sales.length > 0 && (
            <div className="chart-card">
              <h3>{t("dailyRevenue")}</h3>

              <div className="sales-daily-list">
                {report.daily_sales.map((item) => (
                  <div className="sales-daily-item" key={item.date}>
                    <span className="sales-daily-date">{item.date}</span>

                    <div className="status-track">
                      <div
                        className="status-bar status-received"
                        style={{
                          width: `${
                            (Number(item.total_revenue) / maxDailyRevenue) *
                            100
                          }%`,
                        }}
                      />
                    </div>

                    <span className="sales-daily-value">
                      {formatCurrency(item.total_revenue)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="chart-card inventory-table-wrapper">
            <h3>{t("salesItems")}</h3>

            <table className="inventory-table">
              <thead>
                <tr>
                  <th>{t("sale")}</th>
                  <th>{t("product")}</th>
                  <th>{t("qty")}</th>
                  <th>{t("total")}</th>
                  <th>{t("date")}</th>
                </tr>
              </thead>

              <tbody>
                {report.data.length === 0 ? (
                  <tr>
                    <td colSpan={5}>{t("noSalesInPeriod")}</td>
                  </tr>
                ) : (
                  report.data.map((item) => (
                    <tr key={item.sale_id}>
                      <td>#{item.sale_id}</td>
                      <td>{item.product_name}</td>
                      <td>{item.quantity}</td>
                      <td>{formatCurrency(item.total_price)}</td>
                      <td>{new Date(item.created_at).toLocaleString()}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            <div className="inventory-pagination">
              <button
                disabled={report.page <= 1 || loading}
                onClick={() => onPageChange(report.page - 1)}
              >
                {t("previous")}
              </button>

              <span>
                {t("pageOf", {
                  page: report.page,
                  pages: report.total_pages || 1,
                })}
              </span>

              <button
                disabled={report.page >= report.total_pages || loading}
                onClick={() => onPageChange(report.page + 1)}
              >
                {t("next")}
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
}

export default SalesReportView;
