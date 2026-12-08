import type { FormEvent } from "react";

import type { Product } from "../types/product";
import { useI18n } from "../i18n/useI18n";

export interface StockActionForm {
  product_id: string;
  movement_type: string;
  quantity: string;
  actual_stock: string;
  note: string;
}

export type StockActionMode = "movement" | "adjustment";

interface StockActionModalProps {
  mode: StockActionMode;
  form: StockActionForm;
  products: Product[];
  loading: boolean;
  onChange: (form: StockActionForm) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
}

function StockActionModal({
  mode,
  form,
  products,
  loading,
  onChange,
  onSubmit,
  onClose,
}: StockActionModalProps) {
  const { t } = useI18n();

  const isAdjustment = mode === "adjustment";

  return (
    <div className="modal-overlay" onClick={onClose} role="presentation">
      <section
        className="product-form-card modal-card"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3>
            {isAdjustment ? t("adjustStock") : t("recordStockMovement")}
          </h3>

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
            <label>{t("product")}</label>
            <select
              value={form.product_id}
              onChange={(e) =>
                onChange({ ...form, product_id: e.target.value })
              }
              required
            >
              <option value="">{t("selectProduct")}</option>

              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} (stock: {product.stock})
                </option>
              ))}
            </select>
          </div>

          {isAdjustment ? (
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
              />
            </div>
          ) : (
            <div className="form-grid">
              <div className="form-group">
                <label>{t("movementType")}</label>
                <select
                  value={form.movement_type}
                  onChange={(e) =>
                    onChange({ ...form, movement_type: e.target.value })
                  }
                >
                  <option value="IN">{t("inAddStock")}</option>
                  <option value="OUT">{t("outRemoveStock")}</option>
                </select>
              </div>

              <div className="form-group">
                <label>{t("quantity")}</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={form.quantity}
                  onChange={(e) =>
                    onChange({ ...form, quantity: e.target.value })
                  }
                  required
                />
              </div>
            </div>
          )}

          <div className="form-group">
            <label>{t("note")} {t("optional")}</label>
            <input
              value={form.note}
              onChange={(e) => onChange({ ...form, note: e.target.value })}
            />
          </div>

          <div className="form-actions">
            <button type="submit" disabled={loading}>
              {loading
                ? t("saving")
                : isAdjustment
                  ? t("adjustStock")
                  : t("recordMovementBtn")}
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

export default StockActionModal;
