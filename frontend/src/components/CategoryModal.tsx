import type { FormEvent } from "react";

import type { Category } from "../types/category";
import { useI18n } from "../i18n/useI18n";

interface CategoryModalProps {
  editingCategory: Category | null;
  name: string;
  loading: boolean;
  onChange: (name: string) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
}

function CategoryModal({
  editingCategory,
  name,
  loading,
  onChange,
  onSubmit,
  onClose,
}: CategoryModalProps) {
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
          <h3>{editingCategory ? t("editCategory") : t("createCategory")}</h3>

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
          <div className="form-group">
            <label>{t("categoryName")}</label>
            <input
              value={name}
              onChange={(e) => onChange(e.target.value)}
              maxLength={255}
              required
              autoFocus
            />
          </div>

          <div className="form-actions">
            <button type="submit" disabled={loading}>
              {loading
                ? t("saving")
                : editingCategory
                  ? t("updateCategory")
                  : t("createCategory")}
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

export default CategoryModal;
