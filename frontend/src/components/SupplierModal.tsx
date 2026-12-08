import type { FormEvent } from "react";

import type { Supplier } from "../types/supplier";
import { useI18n } from "../i18n/useI18n";

export interface SupplierForm {
  name: string;
  phone: string;
  email: string;
  address: string;
}

interface SupplierModalProps {
  editingSupplier: Supplier | null;
  form: SupplierForm;
  loading: boolean;
  onChange: (form: SupplierForm) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
}

function SupplierModal({
  editingSupplier,
  form,
  loading,
  onChange,
  onSubmit,
  onClose,
}: SupplierModalProps) {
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
          <h3>{editingSupplier ? t("editSupplier") : t("createSupplier")}</h3>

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
              <label>{t("supplierName")}</label>
              <input
                value={form.name}
                onChange={(e) => onChange({ ...form, name: e.target.value })}
                maxLength={255}
                required
              />
            </div>

            <div className="form-group">
              <label>{t("phone")} {t("optional")}</label>
              <input
                value={form.phone}
                onChange={(e) => onChange({ ...form, phone: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label>{t("email")} {t("optional")}</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => onChange({ ...form, email: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label>{t("address")} {t("optional")}</label>
              <input
                value={form.address}
                onChange={(e) =>
                  onChange({ ...form, address: e.target.value })
                }
              />
            </div>
          </div>

          <div className="form-actions">
            <button type="submit" disabled={loading}>
              {loading
                ? t("saving")
                : editingSupplier
                  ? t("updateSupplier")
                  : t("createSupplier")}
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

export default SupplierModal;
