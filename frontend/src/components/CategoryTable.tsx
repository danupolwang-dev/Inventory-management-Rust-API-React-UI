import type { Category } from "../types/category";
import { useI18n } from "../i18n/useI18n";

interface CategoryTableProps {
  categories: Category[];
  loading: boolean;
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
}

function CategoryTable({
  categories,
  loading,
  onEdit,
  onDelete,
}: CategoryTableProps) {
  const { t } = useI18n();

  return (
    <section className="table-card">
      <div className="table-heading">
        <h3>{t("navCategories")}</h3>
        <span>{categories.length}</span>
      </div>

      {loading && <p>{t("loading")}</p>}

      {!loading && categories.length === 0 && <p>{t("noData")}</p>}

      {!loading && categories.length > 0 && (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>{t("name")}</th>
                <th>{t("actions")}</th>
              </tr>
            </thead>

            <tbody>
              {categories.map((category) => (
                <tr key={category.id}>
                  <td>{category.id}</td>
                  <td>
                    <strong>{category.name}</strong>
                  </td>
                  <td>
                    <div className="action-buttons">
                      <button
                        className="edit-button"
                        onClick={() => onEdit(category)}
                      >
                        {t("edit")}
                      </button>

                      <button
                        className="delete-button"
                        onClick={() => onDelete(category)}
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

export default CategoryTable;
