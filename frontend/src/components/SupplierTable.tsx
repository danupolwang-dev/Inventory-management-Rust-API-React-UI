import type { Supplier } from "../types/supplier";
import { useI18n } from "../i18n/useI18n";

interface SupplierTableProps {
  suppliers: Supplier[];
  loading: boolean;
  onEdit: (supplier: Supplier) => void;
  onDelete: (supplier: Supplier) => void;
  onViewPerformance: (supplier: Supplier) => void;
}

function SupplierTable({
  suppliers,
  loading,
  onEdit,
  onDelete,
  onViewPerformance,
}: SupplierTableProps) {
  const { t } = useI18n();

  return (
    <section className="table-card">
      <div className="table-heading">
        <h3>{t("navSuppliers")}</h3>
        <span>{suppliers.length}</span>
      </div>

      {loading && <p>{t("loading")}</p>}

      {!loading && suppliers.length === 0 && <p>{t("noData")}</p>}

      {!loading && suppliers.length > 0 && (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>{t("name")}</th>
                <th>{t("phone")}</th>
                <th>{t("email")}</th>
                <th>{t("address")}</th>
                <th>{t("actions")}</th>
              </tr>
            </thead>

            <tbody>
              {suppliers.map((supplier) => (
                <tr key={supplier.id}>
                  <td>{supplier.id}</td>
                  <td>
                    <strong>{supplier.name}</strong>
                  </td>
                  <td>{supplier.phone || "-"}</td>
                  <td>{supplier.email || "-"}</td>
                  <td>{supplier.address || "-"}</td>
                  <td>
                    <div className="action-buttons">
                      <button
                        className="edit-button"
                        onClick={() => onViewPerformance(supplier)}
                      >
                        {t("stats")}
                      </button>

                      <button
                        className="edit-button"
                        onClick={() => onEdit(supplier)}
                      >
                        {t("edit")}
                      </button>

                      <button
                        className="delete-button"
                        onClick={() => onDelete(supplier)}
                      >
                        {t("delete")}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default SupplierTable;
