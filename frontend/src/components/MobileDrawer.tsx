import { useEffect } from "react";

import SidebarNav from "./SidebarNav";
import type { ViewKey } from "./Sidebar";
import { useI18n } from "../i18n/useI18n";

interface MobileDrawerProps {
  open: boolean;
  activeView: ViewKey;
  role: string | null;
  onChange: (view: ViewKey) => void;
  onClose: () => void;
}

function MobileDrawer({
  open,
  activeView,
  role,
  onChange,
  onClose,
}: MobileDrawerProps) {
  const { t } = useI18n();

  // Escape closes the drawer, and body scroll is locked while it is open.
  useEffect(() => {
    if (!open) return;

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  return (
    <>
      <div
        className={open ? "drawer-backdrop open" : "drawer-backdrop"}
        onClick={onClose}
        role="presentation"
      />

      <aside
        className={open ? "drawer open" : "drawer"}
        role="dialog"
        aria-modal="true"
        aria-label={t("appName")}
        aria-hidden={!open}
      >
        <div className="drawer-header">
          <span>{t("appName")}</span>

          <button
            type="button"
            className="drawer-close"
            onClick={onClose}
            aria-label={t("close")}
          >
            ×
          </button>
        </div>

        <SidebarNav
          activeView={activeView}
          role={role}
          onChange={(view) => {
            onChange(view);
            onClose();
          }}
        />
      </aside>
    </>
  );
}

export default MobileDrawer;
