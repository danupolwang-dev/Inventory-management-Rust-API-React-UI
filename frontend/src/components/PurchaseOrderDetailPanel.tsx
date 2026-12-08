import { useState } from "react";

import type {
  PurchaseOrderFullDetail,
  PurchaseOrderSummary,
  PurchaseOrderReceiptHistory,
} from "../types/purchaseOrder";

import { formatCurrency, formatNumber } from "../utils/format";
import { useI18n } from "../i18n/useI18n";

interface PurchaseOrderDetailPanelProps {
  order: PurchaseOrderFullDetail;
  summary: PurchaseOrderSummary | null;
  receipts: PurchaseOrderReceiptHistory[];
  loading: boolean;
  onReceive: () => void;
  onCancel: (reason: string) => void;
  onClose: () => void;
}

function PurchaseOrderDetailPanel({
  order,
  summary,
  receipts,
  loading,
  onReceive,
  onCancel,
  onClose,
}: PurchaseOrderDetailPanelProps) {
  const { t } = useI18n();

  const [cancelReason, setCancelReason] = useState("");
  const [showCancel, setShowCancel] = useState(false);

  const canAct = order.status === "PENDING";

  return (
    <div className="modal-overlay" onClick={onClose} role="presentation">
      <section
        className="product-form-card modal-card po-detail-card"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3>{t("purchaseOrders")} #{order.id}</h3>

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
            <span>{t("supplier")}</span>
            <strong className="po-small-strong">{order.supplier_name}</strong>
          </div>

          <div className="inventory-summary-card">
            <span>{t("status")}</span>
            <strong className="po-small-strong">
              <span
                className={`stock-alert po-status-${order.status.toLowerCase()}`}
              >
                {order.status}
              </span>
            </strong>
          </div>

          <div className="inventory-summary-card">
            <span>{t("totalAmount")}</span>
            <strong className="po-small-strong">
              {formatCurrency(order.total_amount)}
            </strong>
          </div>
        </div>

        <div className="chart-card inventory-table-wrapper">
          <h3>{t("orderedItems")}</h3>

          <table className="inventory-table">
            <thead>
              <tr>
                <th>{t("product")}</th>
                <th>{t("qty")}</th>
                <th>{t("unitCost")}</th>
                <th>{t("subtotal")}</th>
              </tr>
            </thead>

            <tbody>
              {order.items.map((item) => (
                <tr key={item.id}>
                  <td>{item.product_name}</td>
                  <td>{item.quantity}</td>
                  <td>{formatNumber(item.unit_cost)}</td>
                  <td>{formatNumber(item.subtotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {summary && (
          <div className="chart-card inventory-table-wrapper">
            <h3>{t("receivingSummary")}</h3>

            <p className="inventory-pagination-info">
              {t("ordered")} {formatNumber(summary.total_ordered_quantity)} ·{" "}
              {t("receivedCol")} {formatNumber(summary.total_received_quantity)} ·{" "}
              {t("remaining")} {formatNumber(summary.total_remaining_quantity)}
            </p>

            <table className="inventory-table">
              <thead>
                <tr>
                  <th>{t("product")}</th>
                  <th>{t("ordered")}</th>
                  <th>{t("receivedCol")}</th>
                  <th>{t("remaining")}</th>
                </tr>
              </thead>

              <tbody>
                {summary.items.map((item) => (
                  <tr key={item.purchase_order_item_id}>
                    <td>{item.product_name}</td>
                    <td>{item.ordered_quantity}</td>
                    <td>{item.received_quantity}</td>
                    <td>{item.remaining_quantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {receipts.length > 0 && (
          <div className="chart-card inventory-table-wrapper">
            <h3>{t("receiptHistory")}</h3>

            {receipts.map((receipt) => (
              <div className="po-receipt" key={receipt.id}>
                <p className="inventory-pagination-info">
                  #{receipt.id} · {receipt.receiver_name || t("unknown")} ·{" "}
                  {new Date(receipt.received_at).toLocaleString()}
                  {receipt.note ? ` · ${receipt.note}` : ""}
                </p>

                <table className="inventory-table">
                  <tbody>
                    {receipt.items.map((item) => (
                      <tr key={item.product_id}>
                        <td>{item.product_name}</td>
                        <td>{item.quantity}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        )}

        {canAct && (
          <div className="po-actions">
            <button onClick={onReceive} disabled={loading}>
              {loading ? t("processing") : t("receiveOrder")}
            </button>

            <button
              type="button"
              className="delete-button"
              onClick={() => setShowCancel((value) => !value)}
              disabled={loading}
            >
              {t("cancelOrder")}
            </button>
          </div>
        )}

        {canAct && showCancel && (
          <div className="po-cancel">
            <div className="form-group">
              <label>{t("cancelReasonOptional")}</label>
              <input
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                maxLength={500}
              />
            </div>

            <div className="form-actions">
              <button
                type="button"
                className="delete-button"
                onClick={() => onCancel(cancelReason)}
                disabled={loading}
              >
                {t("confirmCancel")}
              </button>

              <button
                type="button"
                className="secondary-button"
                onClick={() => setShowCancel(false)}
                disabled={loading}
              >
                {t("keepOrder")}
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export default PurchaseOrderDetailPanel;
