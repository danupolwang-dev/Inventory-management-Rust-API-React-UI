import { useI18n } from "../i18n/useI18n";

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel?: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

function ConfirmDialog({
  title,
  message,
  confirmLabel,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const { t } = useI18n();

  return (
    <div className="modal-overlay" onClick={onCancel} role="presentation">
      <section
        className="product-form-card modal-card confirm-card"
        role="alertdialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3>{title}</h3>

          <button
            type="button"
            className="modal-close"
            onClick={onCancel}
            aria-label={t("close")}
          >
            ×
          </button>
        </div>

        <p className="confirm-message">{message}</p>

        <div className="form-actions">
          <button
            type="button"
            className="delete-button"
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? t("deleting") : (confirmLabel ?? t("delete"))}
          </button>

          <button
            type="button"
            className="secondary-button"
            onClick={onCancel}
            disabled={loading}
          >
            {t("cancel")}
          </button>
        </div>
      </section>
    </div>
  );
}

export default ConfirmDialog;
