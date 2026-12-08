import SidebarNav from "./SidebarNav";

export type ViewKey =
  | "overview"
  | "catalogue"
  | "inventory"
  | "suppliers"
  | "categories"
  | "purchase-orders"
  | "stock-movements"
  | "sales"
  | "audit-logs";

interface SidebarProps {
  activeView: ViewKey;
  role: string | null;
  onChange: (view: ViewKey) => void;
}

// Desktop-only sidebar; mobile uses <MobileDrawer>.
function Sidebar({ activeView, role, onChange }: SidebarProps) {
  return (
    <aside className="sidebar">
      <SidebarNav activeView={activeView} role={role} onChange={onChange} />
    </aside>
  );
}

export default Sidebar;
