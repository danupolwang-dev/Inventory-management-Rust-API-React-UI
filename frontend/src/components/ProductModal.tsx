import type { FormEvent } from "react";

import type { Category } from "../types/category";
import type { Product } from "../types/product";
import { useI18n } from "../i18n/useI18n";

export interface ProductForm {
  name: string;
  description: string;
  price: string;
  stock: string;
  category_id: string;
}

interface ProductModalProps {
  editingProduct: Product | null;
  form: ProductForm;
  categories: Category[];
  loading: boolean;
  onChange: (form: ProductForm) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
}

function ProductModal({
  editingProduct,
  form,
  categories,
  loading,
  onChange,
  onSubmit,
  onClose,
}: ProductModalProps) {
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
          <h3>{editingProduct ? t("editProduct") : t("createProduct")}</h3>

          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label={t("close")}
          >
            ×
          </button>
        </div>

        <form onSubmit={onSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label>{t("productName")}</label>
              <input
                value={form.name}
                onChange={(e) => onChange({ ...form, name: e.target.value })}
                maxLength={255}
                required
              />
            </div>

            <div className="form-group">
              <label>{t("price")}</label>
              <input
                type="number"
                min="0"
                step="any"
                value={form.price}
                onChange={(e) => onChange({ ...form, price: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label>{t("description")}</label>
              <input
                value={form.description}
                onChange={(e) =>
                  onChange({ ...form, description: e.target.value })
                }
              />
            </div>

            <div className="form-group">
              <label>{t("categoryOptional")}</label>
              <select
                value={form.category_id}
                onChange={(e) =>
                  onChange({ ...form, category_id: e.target.value })
                }
              >
                <option value="">{t("noCategory")}</option>

                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            {!editingProduct && (
              <div className="form-group">
                <label>{t("initialStock")}</label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.stock}
                  onChange={(e) => onChange({ ...form, stock: e.target.value })}
                  required
                />
              </div>
            )}

            {editingProduct && (
              <div className="form-group">
                <label>{t("currentStock")}</label>
                <input value={editingProduct.stock} disabled />
                <small>{t("stockAdjustHint")}</small>
              </div>
            )}
          </div>

          <div className="form-actions">
            <button type="submit" disabled={loading}>
              {loading
                ? t("saving")
                : editingProduct
                  ? t("updateProduct")
                  : t("createProduct")}
            </button>

            <button
              type="button"
              className="secondary-button"
              onClick={onClose}
            >
              {t("cancel")}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default ProductModal;
