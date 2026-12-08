import type { FormEvent } from "react";

import type { Supplier } from "../types/supplier";
import type { Product } from "../types/product";
import type { CreatePurchaseOrderItem } from "../types/purchaseOrder";

import { formatCurrency } from "../utils/format";
import { useI18n } from "../i18n/useI18n";

export interface PurchaseOrderForm {
  supplier_id: string;
  items: CreatePurchaseOrderItem[];
}

interface PurchaseOrderCreateModalProps {
  form: PurchaseOrderForm;
  suppliers: Supplier[];
  products: Product[];
  loading: boolean;
  onChange: (form: PurchaseOrderForm) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
}

function PurchaseOrderCreateModal({
  form,
  suppliers,
  products,
  loading,
  onChange,
  onSubmit,
  onClose,
}: PurchaseOrderCreateModalProps) {
  const { t } = useI18n();

  function updateItem(
    index: number,
    patch: Partial<CreatePurchaseOrderItem>
  ) {
    const items = form.items.map((item, i) =>
      i === index ? { ...item, ...patch } : item
    );

    onChange({ ...form, items });
  }

  function addItem() {
    onChange({
      ...form,
      items: [...form.items, { product_id: 0, quantity: 1, unit_cost: "" }],
    });
  }

  function removeItem(index: number) {
    onChange({
      ...form,
      items: form.items.filter((_, i) => i !== index),
    });
  }

  const total = form.items.reduce(
    (sum, item) =>
      sum + (Number(item.unit_cost) || 0) * (Number(item.quantity) || 0),
    0
  );

  return (
    <div className="modal-overlay" onClick={onClose} role="presentation">
      <section
        className="product-form-card modal-card po-create-card"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3>{t("createPurchaseOrder")}</h3>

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
            <label>{t("supplier")}</label>
            <select
              value={form.supplier_id}
              onChange={(e) =>
                onChange({ ...form, supplier_id: e.target.value })
              }
              required
            >
              <option value="">{t("selectSupplier")}</option>

              {suppliers.map((supplier) => (
                <option key={supplier.id} value={supplier.id}>
                  {supplier.name}
                </option>
              ))}
            </select>
          </div>

          <div className="po-items-heading">
            <h4>{t("items")}</h4>

            <button
              type="button"
              className="secondary-button"
              onClick={addItem}
            >
              {t("addItem")}
            </button>
          </div>

          {form.items.length === 0 && (
            <p className="po-empty">{t("addAtLeastOneItem")}</p>
          )}

          {form.items.map((item, index) => (
            <div className="po-item-row" key={index}>
              <div className="form-group">
                <label>{t("product")}</label>
                <select
                  value={item.product_id || ""}
                  onChange={(e) =>
                    updateItem(index, {
                      product_id: Number(e.target.value),
                    })
                  }
                  required
                >
                  <option value="">{t("selectProduct")}</option>

                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>{t("quantity")}</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={item.quantity}
                  onChange={(e) =>
                    updateItem(index, { quantity: Number(e.target.value) })
                  }
                  required
                />
              </div>

              <div className="form-group">
                <label>{t("unitCost")}</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={item.unit_cost}
                  onChange={(e) =>
                    updateItem(index, { unit_cost: e.target.value })
                  }
                  required
                />
              </div>

              <button
                type="button"
                className="delete-button po-item-remove"
                onClick={() => removeItem(index)}
                aria-label={t("removeItem")}
              >
                ×
              </button>
            </div>
          ))}

          <p className="po-total">
            {t("estimatedTotal", { total: formatCurrency(total) })}
          </p>

          <div className="form-actions">
            <button type="submit" disabled={loading}>
              {loading ? t("creating") : t("createOrder")}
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

export default PurchaseOrderCreateModal;
