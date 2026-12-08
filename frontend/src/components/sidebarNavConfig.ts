import type { TranslationKey } from "../i18n/messages";
import type { ViewKey } from "./Sidebar";

// `roles` omitted means every logged-in role can see the item.
export const NAV_ITEMS: {
  key: ViewKey;
  labelKey: TranslationKey;
  group: string;
  groupKey: TranslationKey;
  roles?: string[];
}[] = [
  { key: "overview", labelKey: "navOverview", group: "General", groupKey: "groupGeneral" },
  { key: "catalogue", labelKey: "navProducts", group: "Catalogue", groupKey: "groupCatalogue" },
  { key: "inventory", labelKey: "navInventory", group: "Catalogue", groupKey: "groupCatalogue" },
  { key: "suppliers", labelKey: "navSuppliers", group: "Catalogue", groupKey: "groupCatalogue" },
  { key: "categories", labelKey: "navCategories", group: "Catalogue", groupKey: "groupCatalogue" },
  {
    key: "purchase-orders",
    labelKey: "navPurchaseOrders",
    group: "Operations",
    groupKey: "groupOperations",
    roles: ["ADMIN", "MANAGER", "WAREHOUSE"],
  },
  {
    key: "stock-movements",
    labelKey: "navStockMovements",
    group: "Operations",
    groupKey: "groupOperations",
    roles: ["ADMIN", "MANAGER", "WAREHOUSE"],
  },
  {
    key: "sales",
    labelKey: "navSales",
    group: "Operations",
    groupKey: "groupOperations",
    roles: ["ADMIN", "MANAGER", "WAREHOUSE"],
  },
  {
    key: "audit-logs",
    labelKey: "navAuditLogs",
    group: "Operations",
    groupKey: "groupOperations",
    roles: ["ADMIN"],
  },
];

export const GROUPS = ["General", "Catalogue", "Operations"];

export const GROUP_LABELS: Record<string, TranslationKey> = {
  General: "groupGeneral",
  Catalogue: "groupCatalogue",
  Operations: "groupOperations",
};
