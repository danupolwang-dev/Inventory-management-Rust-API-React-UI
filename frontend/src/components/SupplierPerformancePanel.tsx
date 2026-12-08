import type { SupplierPerformance } from "../types/supplier";

import { formatCurrency, formatNumber } from "../utils/format";
import { useI18n } from "../i18n/useI18n";

interface SupplierPerformancePanelProps {
  performance: SupplierPerformance;
  onClose: () => void;
}

function SupplierPerformancePanel({
  performance,
  onClose,
}: SupplierPerformancePanelProps) {
  const { t } = useI18n();

  return (
    <div className="modal-overlay" onClick={onClose} role="presentation">
      <section
        className="product-form-card modal-card"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3>{performance.supplier_name} - {t("performance")}</h3>

          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label={t("close")}
          >
            ×
          </button>
        </div>

        <div className="inventory-summary-grid">
          <div className="inventory-summary-card">
            <span>{t("totalOrders")}</span>
            <strong>
              {formatNumber(performance.total_purchase_orders)}
            </strong>
          </div>

          <div className="inventory-summary-card">
            <span>{t("completed")}</span>
            <strong>
              {formatNumber(performance.completed_purchase_orders)}
            </strong>
          </div>

          <div className="inventory-summary-card">
            <span>{t("open")}</span>
            <strong>{formatNumber(performance.open_purchase_orders)}</strong>
          </div>

          <div className="inventory-summary-card">
            <span>{t("cancelled")}</span>
            <strong>
              {formatNumber(performance.cancelled_purchase_orders)}
            </strong>
          </div>

          <div className="inventory-summary-card">
            <span>{t("orderedQty")}</span>
            <strong>{formatNumber(performance.ordered_quantity)}</strong>
          </div>

          <div className="inventory-summary-card">
            <span>{t("receivedQty")}</span>
            <strong>{formatNumber(performance.received_quantity)}</strong>
          </div>

          <div className="inventory-summary-card">
            <span>{t("receivingRate")}</span>
            <strong>{formatNumber(performance.receiving_rate)}%</strong>
          </div>

          <div className="inventory-summary-card">
            <span>{t("totalOrderValue")}</span>
            <strong>{formatCurrency(performance.total_order_value)}</strong>
          </div>
        </div>
      </section>
    </div>
  );
}

export default SupplierPerformancePanel;
