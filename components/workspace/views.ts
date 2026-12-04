import {
  Boxes,
  Store,
  Utensils,
  ShieldCheck,
  PackageOpen,
  SlidersHorizontal,
  PanelsTopLeft,
  type LucideIcon,
} from "lucide-react";

type View = {
  label: string;
  title: string;
  context: string;
  icon: LucideIcon;
};

export const views = {
  vendor: {
    label: "Vendor",
    title: "Order management",
    context: "Mama T’s Kitchen",
    icon: Store,
  },
  admin: {
    label: "Admin",
    title: "Application review",
    context: "Marketplace operations",
    icon: ShieldCheck,
  },
  foodie: {
    label: "Foodie",
    title: "Order history",
    context: "Food patron",
    icon: Utensils,
  },
  supplier: {
    label: "Supplier",
    title: "Supply fulfilment",
    context: "Kitchen supplies",
    icon: PackageOpen,
  },
  fields: {
    label: "Form fields",
    title: "Form fields",
    context: "Component library",
    icon: SlidersHorizontal,
  },
  components: {
    label: "Actions & feedback",
    title: "Actions & feedback",
    context: "Component library",
    icon: Boxes,
  },
  tables: {
    label: "Tables & cards",
    title: "Tables & cards",
    context: "Component library",
    icon: PanelsTopLeft,
  },
} satisfies Record<string, View>;

export type WorkspaceView = keyof typeof views;
export const roleViews = ["vendor", "admin", "foodie", "supplier"] as const;
export const libraryViews = ["fields", "components", "tables"] as const;

export function isWorkspaceView(value: string): value is WorkspaceView {
  return Object.hasOwn(views, value);
}
