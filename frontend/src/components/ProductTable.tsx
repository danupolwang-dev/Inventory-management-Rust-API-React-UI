import type { Category } from "../types/category";
import type { Product } from "../types/product";
import { useI18n } from "../i18n/useI18n";

interface ProductTableProps {
  products: Product[];
  categories: Category[];
  page: number;
  totalPages: number;
  loading: boolean;
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
  onReconcile: (product: Product) => void;
  onPageChange: (page: number) => void;
}

function ProductTable({
  products,
  categories,
  page,
  totalPages,
  loading,
  onEdit,
  onDelete,
  onReconcile,
  onPageChange,
}: ProductTableProps) {
  const { t } = useI18n();

  function categoryName(categoryId: number | null): string {
    return categories.find((c) => c.id === categoryId)?.name ?? "-";
  }

  return (
    <section className="table-card">
      <div className="table-heading">
        <h3>{t("navProducts")}</h3>
        <span>{products.length}</span>
      </div>

      {loading && <p>{t("loading")}</p>}

      {!loading && products.length === 0 && <p>{t("noData")}</p>}

      {!loading && products.length > 0 && (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>{t("productName")}</th>
                <th>{t("price")}</th>
                <th>{t("stock")}</th>
                <th>{t("category")}</th>
                <th>{t("actions")}</th>
              </tr>
            </thead>

            <tbody>
              {products.map((product) => (
                <tr key={product.id}>
                  <td>{product.id}</td>
                  <td>
                    <strong>{product.name}</strong>
                    <small>{product.description || "-"}</small>
                  </td>
                  <td>{Number(product.price).toLocaleString()}</td>
                  <td>{product.stock}</td>
                  <td>{categoryName(product.category_id)}</td>
                  <td>
                    <div className="action-buttons">
                      <button
                        className="edit-button"
                        onClick={() => onReconcile(product)}
                      >
                        {t("reconcile")}
                      </button>

                      <button
                        className="edit-button"
                        onClick={() => onEdit(product)}
                      >
                        {t("edit")}
                      </button>

                      <button
                        className="delete-button"
                        onClick={() => onDelete(product)}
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

      <div className="pagination">
        <button
          className="secondary-button"
          disabled={page <= 1 || loading}
          onClick={() => onPageChange(page - 1)}
        >
          {t("previous")}
        </button>

        <span>
          {t("pageOf", { page, pages: totalPages })}
        </span>

        <button
          className="secondary-button"
          disabled={page >= totalPages || loading}
          onClick={() => onPageChange(page + 1)}
        >
          {t("next")}
        </button>
      </div>
    </section>
  );
}

export default ProductTable;
