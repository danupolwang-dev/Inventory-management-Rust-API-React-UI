import type { AuditLog, AuditLogResponse } from "../types/auditLog";
import { useI18n } from "../i18n/useI18n";

interface AuditLogTableProps {
  logs: AuditLogResponse | null;
  action: string;
  loading: boolean;
  onActionChange: (action: string) => void;
  onPageChange: (page: number) => void;
}

function valuesPreview(values: unknown): string {
  if (values === null || values === undefined) return "-";

  const text =
    typeof values === "string" ? values : JSON.stringify(values);

  return text.length > 60 ? `${text.slice(0, 60)}…` : text;
}

function AuditLogTable({
  logs,
  action,
  loading,
  onActionChange,
  onPageChange,
}: AuditLogTableProps) {
  const { t } = useI18n();

  const actionFilters = [
    { value: "", label: t("allActions") },
    { value: "CREATE", label: t("create") },
    { value: "UPDATE", label: t("update") },
    { value: "DELETE", label: t("delete") },
    { value: "ADJUSTMENT", label: t("adjustment") },
    { value: "RECEIVE", label: t("receive") },
  ];

  function rowActionClass(entry: AuditLog): string {
    return `stock-alert audit-action-${entry.action.toLowerCase()}`;
  }

  return (
    <section className="table-card">
      <div className="table-heading">
        <h3>{t("auditLogs")}</h3>
        <span>{logs?.total ?? 0}</span>
      </div>

      <div className="inventory-filter">
        <label htmlFor="audit-action-filter">{t("action")}</label>

        <select
          id="audit-action-filter"
          value={action}
          onChange={(e) => onActionChange(e.target.value)}
        >
          {actionFilters.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </div>

      {loading && <p>{t("loading")}</p>}

      {!loading && logs && logs.data.length === 0 && <p>{t("noData")}</p>}

      {!loading && logs && logs.data.length > 0 && (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>{t("action")}</th>
                <th>{t("entity")}</th>
                <th>{t("description")}</th>
                <th>{t("oldToNew")}</th>
                <th>{t("user")}</th>
                <th>{t("date")}</th>
              </tr>
            </thead>

            <tbody>
              {logs.data.map((entry) => (
                <tr key={entry.id}>
                  <td>#{entry.id}</td>
                  <td>
                    <span className={rowActionClass(entry)}>
                      {entry.action}
                    </span>
                  </td>
                  <td>
                    {entry.entity_type}
                    {entry.entity_id !== null ? ` #${entry.entity_id}` : ""}
                  </td>
                  <td>{entry.description || "-"}</td>
                  <td className="audit-values">
                    {valuesPreview(entry.old_values)} →{" "}
                    {valuesPreview(entry.new_values)}
                  </td>
                  <td>{entry.user_id ?? "-"}</td>
                  <td>{entry.created_at}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {logs && (
        <div className="pagination">
          <button
            className="secondary-button"
            disabled={logs.page <= 1 || loading}
            onClick={() => onPageChange(logs.page - 1)}
          >
            {t("previous")}
          </button>

          <span>
            {t("pageOf", { page: logs.page, pages: logs.total_pages || 1 })}
          </span>

          <button
            className="secondary-button"
            disabled={logs.page >= logs.total_pages || loading}
            onClick={() => onPageChange(logs.page + 1)}
          >
            {t("next")}
          </button>
        </div>
      )}
    </section>
  );
}

export default AuditLogTable;
