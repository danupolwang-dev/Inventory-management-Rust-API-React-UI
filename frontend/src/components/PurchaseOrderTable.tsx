import type {
  PurchaseOrderListItem,
  PurchaseOrderPagination,
} from "../types/purchaseOrder";
import { useI18n } from "../i18n/useI18n";

interface PurchaseOrderTableProps {
  orders: PurchaseOrderListItem[];
  pagination: PurchaseOrderPagination;
  status: string;
  loading: boolean;
  onStatusChange: (status: string) => void;
  onOpen: (order: PurchaseOrderListItem) => void;
  onPageChange: (page: number) => void;
}

function PurchaseOrderTable({
  orders,
  pagination,
  status,
  loading,
  onStatusChange,
  onOpen,
  onPageChange,
}: PurchaseOrderTableProps) {
  const { t } = useI18n();

  const statusFilters = [
    { value: "", label: t("allStatuses") },
    { value: "PENDING", label: t("pending") },
    { value: "PARTIAL", label: t("partial") },
    { value: "RECEIVED", label: t("received") },
    { value: "CANCELLED", label: t("cancelled") },
  ];

  return (
    <section className="table-card">
      <div className="table-heading">
        <h3>{t("purchaseOrders")}</h3>
        <span>{pagination.total}</span>
      </div>

      <div className="inventory-filter">
        <label htmlFor="po-status-filter">{t("status")}</label>

        <select
          id="po-status-filter"
          value={status}
          onChange={(e) => onStatusChange(e.target.value)}
        >
          {statusFilters.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </div>

      {loading && <p>{t("loading")}</p>}

      {!loading && orders.length === 0 && <p>{t("noData")}</p>}

      {!loading && orders.length > 0 && (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>{t("supplier")}</th>
                <th>{t("status")}</th>
                <th>{t("created")}</th>
                <th>{t("actions")}</th>
              </tr>
            </thead>

            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td>#{order.id}</td>
                  <td>
                    <strong>{order.supplier_name}</strong>
                  </td>
                  <td>
                    <span
                      className={`stock-alert po-status-${order.status.toLowerCase()}`}
                    >
                      {order.status}
                    </span>
                  </td>
                  <td>{new Date(order.created_at).toLocaleDateString()}</td>
                  <td>
                    <div className="action-buttons">
                      <button
                        className="edit-button"
                        onClick={() => onOpen(order)}
                      >
                        {t("view")}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="pagination">
        <button
          className="secondary-button"
          disabled={pagination.page <= 1 || loading}
          onClick={() => onPageChange(pagination.page - 1)}
        >
          {t("previous")}
        </button>

        <span>
          {t("pageOf", {
            page: pagination.page,
            pages: pagination.total_pages || 1,
          })}
        </span>

        <button
          className="secondary-button"
          disabled={pagination.page >= pagination.total_pages || loading}
          onClick={() => onPageChange(pagination.page + 1)}
        >
          {t("next")}
        </button>
      </div>
    </section>
  );
}

export default PurchaseOrderTable;
