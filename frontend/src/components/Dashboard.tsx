
import { useEffect, useState } from "react";

import {
  getDashboardStatistics,
  getDashboardCharts,
} from "../services/dashboardService";

import {
  getLowStockProducts,
  getInventoryValuation,
} from "../services/inventoryService";

import type {
  DashboardStatistics,
  DashboardChartsResponse,
} from "../types/dashboard";

import type {
  LowStockResponse,
  InventoryValuationResponse,
} from "../types/inventory";

import {
  formatCurrency,
  formatDecimal,
  formatNumber,
} from "../utils/format";
import { useI18n } from "../i18n/useI18n";

interface DashboardProps {
  view: "overview" | "inventory";
}

function Dashboard({ view }: DashboardProps) {
  const { t } = useI18n();
  const [statistics, setStatistics] =
    useState<DashboardStatistics | null>(null);

  const [charts, setCharts] =
    useState<DashboardChartsResponse | null>(null);

  const [lowStock, setLowStock] =
    useState<LowStockResponse | null>(null);

  const [lowStockPage, setLowStockPage] = useState(1);
  const [lowStockLevel, setLowStockLevel] = useState("ALL");

  const [valuation, setValuation] =
    useState<InventoryValuationResponse | null>(null);

  const [valuationPage, setValuationPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [inventoryError, setInventoryError] = useState("");
  const [inventoryLoading, setInventoryLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      setLoading(true);
      setError("");

      try {
        const [statisticsData, chartsData] = await Promise.all([
          getDashboardStatistics(),
          getDashboardCharts(),
        ]);

        setStatistics(statisticsData);
        setCharts(chartsData);
      } catch (err: unknown) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load dashboard data."
        );
      } finally {
        setLoading(false);
      }
    }

    void loadDashboard();
  }, []);

  async function loadLowStock(
    page = lowStockPage,
    level = lowStockLevel
  ) {
    setInventoryLoading(true);

    try {
      const result = await getLowStockProducts(page, 10, level);
      setLowStock(result);
      setLowStockPage(result.page);
    } catch (err: unknown) {
      setInventoryError(
        err instanceof Error
          ? err.message
          : "Unable to load low stock products."
      );
    } finally {
      setInventoryLoading(false);
    }
  }

  async function loadValuation(page = valuationPage) {
    setInventoryLoading(true);

    try {
      const result = await getInventoryValuation(page, 10);
      setValuation(result);
      setValuationPage(result.page);
    } catch (err: unknown) {
      setInventoryError(
        err instanceof Error
          ? err.message
          : "Unable to load inventory valuation."
      );
    } finally {
      setInventoryLoading(false);
    }
  }

  useEffect(() => {
    void loadLowStock(1, "ALL");
    void loadValuation(1);
    // Runs once on mount; reloads are triggered by the filter and pagination.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (view === "overview" && loading) {
    return (
      <section className="dashboard-overview">
        <p>Loading dashboard...</p>
      </section>
    );
  }

  if (view === "overview" && (error || !statistics || !charts)) {
    return (
      <section className="dashboard-overview">
        <p className="error">
          {error || "Unable to load dashboard data."}
        </p>
      </section>
    );
  }

  const formattedInventoryValue = formatCurrency(
    statistics?.total_inventory_value ?? 0
  );

  const maxMovement = charts
    ? Math.max(
        1,
        ...charts.stock_movements.flatMap((item) => [
          item.stock_in,
          item.stock_out,
        ])
      )
    : 1;

  const maxPurchaseOrders = charts
    ? Math.max(
        1,
        ...charts.purchase_order_status.map((item) => item.total)
      )
    : 1;

  const statusLabels: Record<string, string> = {
    PENDING: t("pending"),
    PARTIAL: t("partial"),
    RECEIVED: t("received"),
    CANCELLED: t("cancelled"),
  };

  return (
    <section className="dashboard-overview">
      {view === "overview" && statistics && charts && (
        <>
      <div className="dashboard-section-heading">
        <div>
          <h2>{t("dashboardOverview")}</h2>
          <p>{t("dashboardSubtitle")}</p>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="statistics-grid">
        <div className="stat-card">
          <span className="stat-label">{t("totalProducts")}</span>
          <strong>{formatNumber(statistics.total_products)}</strong>
        </div>

        <div className="stat-card">
          <span className="stat-label">{t("outOfStock")}</span>
          <strong>{formatNumber(statistics.out_of_stock_products)}</strong>
        </div>

        <div className="stat-card">
          <span className="stat-label">{t("lowStock")}</span>
          <strong>{formatNumber(statistics.low_stock_products)}</strong>
        </div>

        <div className="stat-card">
          <span className="stat-label">{t("totalSuppliers")}</span>
          <strong>{formatNumber(statistics.total_suppliers)}</strong>
        </div>

        <div className="stat-card">
          <span className="stat-label">{t("totalPurchaseOrders")}</span>
          <strong>{formatNumber(statistics.total_purchase_orders)}</strong>
        </div>

        <div className="stat-card">
          <span className="stat-label">{t("pendingPurchaseOrders")}</span>
          <strong>{formatNumber(statistics.pending_purchase_orders)}</strong>
        </div>

        <div className="stat-card stat-card-wide">
          <span className="stat-label">{t("totalInventoryValue")}</span>
          <strong>{formattedInventoryValue}</strong>
        </div>

        <div className="stat-card">
          <span className="stat-label">{t("totalStockIn")}</span>
          <strong>{formatNumber(statistics.total_stock_in)}</strong>
        </div>

        <div className="stat-card">
          <span className="stat-label">{t("totalStockOut")}</span>
          <strong>{formatNumber(statistics.total_stock_out)}</strong>
        </div>
      </div>

      {/* Charts */}
      <div className="dashboard-charts">
        <div className="chart-card">
          <h3>{t("stockMovement7d")}</h3>

          <div className="chart-legend">
            <span>
              <i className="legend-in" /> {t("stockIn")}
            </span>
            <span>
              <i className="legend-out" /> {t("stockOut")}
            </span>
          </div>

          <div className="movement-chart">
            {charts.stock_movements.map((item) => (
              <div className="movement-day" key={item.date}>
                <div className="movement-bars">
                  <div
                    className="movement-bar stock-in-bar"
                    style={{
                      height: `${(item.stock_in / maxMovement) * 100}%`,
                    }}
                    title={`${t("stockIn")}: ${item.stock_in}`}
                  />

                  <div
                    className="movement-bar stock-out-bar"
                    style={{
                      height: `${(item.stock_out / maxMovement) * 100}%`,
                    }}
                    title={`${t("stockOut")}: ${item.stock_out}`}
                  />
                </div>

                <span className="movement-date">
                  {item.date.slice(5)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="chart-card">
          <h3>{t("purchaseOrderStatus")}</h3>

          <div className="purchase-status-list">
            {charts.purchase_order_status.map((item) => (
              <div className="purchase-status-item" key={item.status}>
                <div className="purchase-status-info">
                  <span>
                    {statusLabels[item.status] || item.status}
                  </span>
                  <strong>{item.total}</strong>
                </div>

                <div className="status-track">
                  <div
                    className={`status-bar status-${item.status.toLowerCase()}`}
                    style={{
                      width: `${(item.total / maxPurchaseOrders) * 100}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
        </>
      )}

      {view === "inventory" && (
        <>
      {/* Low Stock Alert */}
      <div className="inventory-section">
        <div className="dashboard-section-heading">
          <div>
            <h2>{t("lowStockAlert")}</h2>
            <p>{t("lowStockSubtitle")}</p>
          </div>
        </div>

        {inventoryError && (
          <p className="error">{inventoryError}</p>
        )}

        {inventoryLoading && !lowStock && (
          <p>Loading low stock products...</p>
        )}

        {lowStock && (
          <>
            <div className="inventory-summary-grid">
              <div className="inventory-summary-card">
                <span>{t("outOfStock")}</span>
                <strong>{lowStock.out_of_stock}</strong>
              </div>

              <div className="inventory-summary-card">
                <span>{t("criticalStock")}</span>
                <strong>{lowStock.critical}</strong>
              </div>

              <div className="inventory-summary-card">
                <span>{t("lowStock")}</span>
                <strong>{lowStock.low_stock}</strong>
              </div>
            </div>

            <div className="inventory-filter">
              <label htmlFor="low-stock-level">{t("alertLevel")}</label>

              <select
                id="low-stock-level"
                value={lowStockLevel}
                onChange={(e) => {
                  const level = e.target.value;
                  setLowStockLevel(level);
                  setLowStockPage(1);
                  void loadLowStock(1, level);
                }}
              >
                <option value="ALL">{t("allLevels")}</option>
                <option value="OUT_OF_STOCK">{t("outOfStock")}</option>
                <option value="CRITICAL">{t("critical")}</option>
                <option value="LOW_STOCK">{t("lowStock")}</option>
              </select>
            </div>

            <div className="inventory-table-wrapper">
              <table className="inventory-table">
                <thead>
                  <tr>
                    <th>{t("product")}</th>
                    <th>{t("stock")}</th>
                    <th>{t("alertLevel")}</th>
                  </tr>
                </thead>

                <tbody>
                  {lowStock.data.length === 0 ? (
                    <tr>
                      <td colSpan={3}>{t("noData")}</td>
                    </tr>
                  ) : (
                    lowStock.data.map((item) => (
                      <tr key={item.product_id}>
                        <td>{item.product_name}</td>
                        <td>{item.stock}</td>
                        <td>
                          <span
                            className={`stock-alert alert-${item.alert_level.toLowerCase()}`}
                          >
                            {item.alert_level.replaceAll("_", " ")}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="inventory-pagination">
              <button
                disabled={lowStockPage <= 1}
                onClick={() => void loadLowStock(lowStockPage - 1)}
              >
                {t("previous")}
              </button>

              <span>
                {t("pageOf", {
                  page: lowStock?.page ?? 1,
                  pages: lowStock?.total_pages ?? 1,
                })}
              </span>

              <button
                disabled={lowStockPage >= (lowStock?.total_pages ?? 1)}
                onClick={() => void loadLowStock(lowStockPage + 1)}
              >
                {t("next")}
              </button>
            </div>
          </>
        )}
      </div>

      {/* Inventory Valuation */}
      <div className="inventory-section">
        <div className="dashboard-section-heading">
          <div>
            <h2>{t("inventoryValuation")}</h2>
            <p>{t("inventoryValuationSubtitle")}</p>
          </div>
        </div>

        {inventoryLoading && !valuation && (
          <p>Loading inventory valuation...</p>
        )}

        {valuation && (
          <>
            <div className="inventory-summary-grid">
              <div className="inventory-summary-card">
                <span>{t("totalProducts")}</span>
                <strong>
                  {formatNumber(valuation.summary.total_products)}
                </strong>
              </div>

              <div className="inventory-summary-card">
                <span>{t("totalUnits")}</span>
                <strong>
                  {formatNumber(valuation.summary.total_units)}
                </strong>
              </div>

              <div className="inventory-summary-card">
                <span>{t("totalValue")}</span>
                <strong>
                  {formatCurrency(valuation.summary.total_inventory_value)}
                </strong>
              </div>
            </div>

            <div className="chart-card inventory-table-wrapper">
              <h3>{t("valueByCategory")}</h3>

              <table className="inventory-table">
                <thead>
                  <tr>
                    <th>{t("category")}</th>
                    <th>{t("productsCol")}</th>
                    <th>{t("units")}</th>
                    <th>{t("inventoryValue")}</th>
                  </tr>
                </thead>

                <tbody>
                  {valuation.categories.length === 0 ? (
                    <tr>
                      <td colSpan={4}>{t("noData")}</td>
                    </tr>
                  ) : (
                    valuation.categories.map((category) => (
                      <tr key={category.category_id ?? "uncategorized"}>
                        <td>{category.category_name}</td>
                        <td>{category.product_count}</td>
                        <td>{category.total_units}</td>
                        <td>
                          {formatDecimal(category.inventory_value)} THB
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="chart-card inventory-table-wrapper">
              <h3>{t("productValuation")}</h3>

              <table className="inventory-table">
                <thead>
                  <tr>
                    <th>{t("product")}</th>
                    <th>{t("category")}</th>
                    <th>{t("stock")}</th>
                    <th>{t("unitPrice")}</th>
                    <th>{t("totalValue")}</th>
                  </tr>
                </thead>

                <tbody>
                  {valuation.products.length === 0 ? (
                    <tr>
                      <td colSpan={5}>{t("noData")}</td>
                    </tr>
                  ) : (
                    valuation.products.map((product) => (
                      <tr key={product.product_id}>
                        <td>{product.product_name}</td>
                        <td>{product.category_name}</td>
                        <td>{product.stock}</td>
                        <td>
                          {formatNumber(product.unit_price)} THB
                        </td>
                        <td>
                          {formatDecimal(product.inventory_value)} THB
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

              <p className="inventory-pagination-info">
                {t("showingXofY", {
                  shown: valuation.products.length,
                  total: valuation.total,
                })}
              </p>

              <div className="inventory-pagination">
                <button
                  disabled={valuationPage <= 1}
                  onClick={() => void loadValuation(valuationPage - 1)}
                >
                  {t("previous")}
                </button>

                <span>
                  {t("pageOf", {
                    page: valuation?.page ?? 1,
                    pages: valuation?.total_pages ?? 1,
                  })}
                </span>

                <button
                  disabled={valuationPage >= (valuation?.total_pages ?? 1)}
                  onClick={() => void loadValuation(valuationPage + 1)}
                >
                  {t("next")}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
        </>
      )}
    </section>
  );
}

export default Dashboard;
