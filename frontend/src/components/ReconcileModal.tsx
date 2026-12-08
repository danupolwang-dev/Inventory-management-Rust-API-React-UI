import type { FormEvent } from "react";

import type { Product } from "../types/product";
import { useI18n } from "../i18n/useI18n";

interface ReconcileForm {
  actual_stock: string;
  note: string;
}

interface ReconcileModalProps {
  product: Product;
  form: ReconcileForm;
  loading: boolean;
  onChange: (form: ReconcileForm) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
}

function ReconcileModal({
  product,
  form,
  loading,
  onChange,
  onSubmit,
  onClose,
}: ReconcileModalProps) {
  const { t } = useI18n();

  const difference = Number(form.actual_stock || 0) - product.stock;

  return (
    <div className="modal-overlay" onClick={onClose} role="presentation">
      <section
        className="product-form-card modal-card"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3>{t("reconcileStock")}</h3>

          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label={t("close")}
          >
            ×
          </button>
        </div>

        <p className="confirm-message">
          <strong>{product.name}</strong> — {t("stock")}: {product.stock}
        </p>

        <form onSubmit={onSubmit}>
          <div className="form-group">
            <label>{t("actualStock")}</label>
            <input
              type="number"
              min="0"
              step="1"
              value={form.actual_stock}
              onChange={(e) =>
                onChange({ ...form, actual_stock: e.target.value })
              }
              required
              autoFocus
            />
          </div>

          <p className="inventory-pagination-info">
            {t("difference")}: {difference > 0 ? `+${difference}` : difference}
          </p>

          <div className="form-group">
            <label>{t("adjustmentNoteRequired")}</label>
            <input
              value={form.note}
              onChange={(e) => onChange({ ...form, note: e.target.value })}
              maxLength={500}
              required
            />
          </div>

          <div className="form-actions">
            <button type="submit" disabled={loading}>
              {loading ? t("reconciling") : t("reconcile")}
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

export default ReconcileModal;
