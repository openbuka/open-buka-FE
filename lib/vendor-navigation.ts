import type { VendorRole } from "./vendor-auth-types";

export const navItems = [
  { key: "dashboard", label: "Dashboard", title: "Vendor dashboard" },
  { key: "orders", label: "Orders", title: "Orders" },
  { key: "menu", label: "Menu", title: "Your menu" },
  { key: "inventory", label: "Inventory", title: "Kitchen inventory" },
  { key: "suppliers", label: "Suppliers", title: "Your suppliers" },
  { key: "storefront", label: "Storefront", title: "Your storefront" },
  { key: "analytics", label: "Analytics", title: "Sales analytics" },
  { key: "team", label: "Team", title: "Your team" },
  { key: "settings", label: "Settings", title: "Account settings" },
] as const;

export type VendorView = (typeof navItems)[number]["key"];

const staffViews: Record<
  Exclude<VendorRole, "management">,
  readonly VendorView[]
> = {
  waiter: ["orders", "settings"],
  "order-desk": ["dashboard", "orders", "settings"],
  kitchen: ["orders", "menu", "inventory", "settings"],
  catalogue: ["menu", "settings"],
  finance: ["analytics", "settings"],
};

export function availableVendorPages(role: VendorRole) {
  return navItems.filter(
    ({ key }) => role === "management" || staffViews[role].includes(key),
  );
}

export function vendorHomePath(role: VendorRole) {
  return "/vendor/" + availableVendorPages(role)[0].key;
}

export const settingsTabs = [
  "profile",
  "password",
  "notifications",
  "verification",
  "reviews",
] as const;
export type VendorSettingsTab = (typeof settingsTabs)[number];

export function vendorSettingsPath(tab: VendorSettingsTab) {
  return tab === "profile" ? "/vendor/settings" : "/vendor/settings/" + tab;
}
