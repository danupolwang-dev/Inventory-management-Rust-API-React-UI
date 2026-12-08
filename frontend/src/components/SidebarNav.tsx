import { useI18n } from "../i18n/useI18n";
import type { ViewKey } from "./Sidebar";
import { GROUP_LABELS, GROUPS, NAV_ITEMS } from "./sidebarNavConfig";

interface SidebarNavProps {
  activeView: ViewKey;
  role: string | null;
  onChange: (view: ViewKey) => void;
}

// The grouped menu itself; shared by the desktop sidebar and mobile drawer.
function SidebarNav({ activeView, role, onChange }: SidebarNavProps) {
  const { t } = useI18n();

  return (
    <nav className="sidebar-nav">
      {GROUPS.map((group) => (
        <div className="sidebar-group" key={group}>
          <p className="sidebar-group-label">{t(GROUP_LABELS[group])}</p>

          {NAV_ITEMS.filter(
            (item) =>
              item.group === group &&
              (!item.roles || (role !== null && item.roles.includes(role)))
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              className={
                activeView === item.key
                  ? "sidebar-item active"
                  : "sidebar-item"
              }
              onClick={() => onChange(item.key)}
            >
              {t(item.labelKey)}
            </button>
          ))}
        </div>
      ))}
    </nav>
  );
}

export default SidebarNav;
