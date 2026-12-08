import type {
  StockMovementHistory,
  StockMovementPagination,
} from "../types/stockMovement";
import { useI18n } from "../i18n/useI18n";

interface StockMovementTableProps {
  movements: StockMovementHistory[];
  pagination: StockMovementPagination;
  movementType: string;
  loading: boolean;
  onTypeChange: (type: string) => void;
  onPageChange: (page: number) => void;
}

function StockMovementTable({
  movements,
  pagination,
  movementType,
  loading,
  onTypeChange,
  onPageChange,
}: StockMovementTableProps) {
  const { t } = useI18n();

  const typeFilters = [
    { value: "", label: t("allTypes") },
    { value: "IN", label: t("in") },
    { value: "OUT", label: t("out") },
    { value: "ADJUSTMENT", label: t("adjustment") },
  ];

  return (
    <section className="table-card">
      <div className="table-heading">
        <h3>{t("stockMovements")}</h3>
        <span>{pagination.total}</span>
      </div>

      <div className="inventory-filter">
        <label htmlFor="sm-type-filter">{t("type")}</label>

        <select
          id="sm-type-filter"
          value={movementType}
          onChange={(e) => onTypeChange(e.target.value)}
        >
          {typeFilters.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </div>

      {loading && <p>{t("loading")}</p>}

      {!loading && movements.length === 0 && <p>{t("noData")}</p>}

      {!loading && movements.length > 0 && (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>{t("product")}</th>
                <th>{t("type")}</th>
                <th>{t("qty")}</th>
                <th>{t("by")}</th>
                <th>{t("note")}</th>
                <th>{t("date")}</th>
              </tr>
            </thead>

            <tbody>
              {movements.map((movement) => (
                <tr key={movement.id}>
                  <td>#{movement.id}</td>
                  <td>
                    <strong>{movement.product_name}</strong>
                  </td>
                  <td>
                    <span
                      className={`stock-alert sm-type-${movement.movement_type.toLowerCase()}`}
                    >
                      {movement.movement_type}
                    </span>
                  </td>
                  <td>{movement.quantity}</td>
                  <td>{movement.user_name || "-"}</td>
                  <td>{movement.note || "-"}</td>
                  <td>
                    {new Date(movement.created_at).toLocaleString()}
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

export default StockMovementTable;
