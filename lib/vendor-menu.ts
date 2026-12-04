import type { VendorRole } from "./vendor-auth-types";

export type VendorMenuItem = {
  id: string;
  version: number;
  name: string;
  category: string;
  price: number;
  photo?: string | null;
  status: "available" | "paused" | "archived";
  description: string;
  station: string;
  prepMinutes: number | null;
  ingredients: string;
  allergens: string;
  prepNotes: string;
  portions: number | null;
};

export type MenuItemDetails = Omit<
  VendorMenuItem,
  "id" | "version" | "status"
> & {
  status: "available" | "paused";
};
export type OrderMenuItem = Pick<
  VendorMenuItem,
  "id" | "name" | "price" | "status" | "portions"
>;

export function orderMenuItem({
  id,
  name,
  price,
  status,
  portions,
}: VendorMenuItem): OrderMenuItem {
  return { id, name, price, status, portions };
}

export type MenuActionResult =
  | { ok: true; itemId: string }
  | {
      ok: false;
      error: string;
      fieldErrors?: Partial<Record<keyof VendorMenuItem, string>>;
    };

export function canManageMenu(role: VendorRole) {
  return role === "management" || role === "catalogue";
}
export function canOperateMenu(role: VendorRole) {
  return canManageMenu(role) || role === "kitchen";
}
export function menuAvailability(
  item: Pick<VendorMenuItem, "status" | "portions">,
) {
  if (item.status === "archived") return "Archived";
  if (item.status === "paused") return "Paused";
  return item.portions === 0 ? "Sold out" : "Available";
}
export const menuItemKey = (name: string) =>
  name.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();

const wuseMenu: MenuItemDetails[] = [
  {
    name: "Jollof rice + chicken",
    category: "Rice dishes",
    price: 6500,
    description: "Smoky tomato rice with grilled chicken and fried plantain.",
    station: "Hot kitchen",
    prepMinutes: 15,
    portions: 18,
    status: "available",
    ingredients: "Rice, tomato, pepper, chicken, plantain, stock, spices.",
    allergens: "",
    prepNotes:
      "Portion the rice with one grilled chicken leg. Pack plantain separately for delivery.",
  },
  {
    name: "Spicy beef shawarma",
    category: "Wraps",
    price: 4500,
    description:
      "Griddled flatbread filled with spiced beef, cabbage and chilli sauce.",
    station: "Grill",
    prepMinutes: 10,
    portions: 4,
    status: "available",
    ingredients: "Wheat flatbread, beef, cabbage, egg mayonnaise, chilli.",
    allergens: "Wheat, egg",
    prepNotes:
      "Drain the slaw before rolling. Toast the wrapped shawarma seam-side down.",
  },
  {
    name: "Chicken suya wrap",
    category: "Wraps",
    price: 5000,
    description: "Suya-spiced chicken with crunchy slaw in a warm flatbread.",
    station: "Grill",
    prepMinutes: 12,
    portions: null,
    status: "available",
    ingredients:
      "Wheat flatbread, chicken, groundnut suya spice, cabbage, onion.",
    allergens: "Wheat, groundnut",
    prepNotes:
      "Slice the chicken just before service. Add the slaw and roll tightly.",
  },
  {
    name: "Ofada rice + ayamase",
    category: "Rice dishes",
    price: 5400,
    description: "Ofada rice with green pepper stew and assorted meats.",
    station: "Hot kitchen",
    prepMinutes: 15,
    portions: 0,
    status: "available",
    ingredients:
      "Ofada rice, green pepper, palm oil, beef, crayfish, locust beans.",
    allergens: "Crustaceans (crayfish)",
    prepNotes: "Ladle stew into a separate pot for takeaway.",
  },
  {
    name: "Chilled zobo",
    category: "Drinks",
    price: 1200,
    description: "A chilled hibiscus and ginger drink with pineapple.",
    station: "Drinks",
    prepMinutes: 2,
    portions: 12,
    status: "available",
    ingredients: "Hibiscus, ginger, pineapple, sugar, water.",
    allergens: "",
    prepNotes: "Shake before pouring. Serve one chilled bottle per portion.",
  },
  {
    name: "Fried plantain",
    category: "Sides",
    price: 1500,
    description: "A side of golden fried ripe plantain.",
    station: "Fryer",
    prepMinutes: 8,
    portions: null,
    status: "paused",
    ingredients: "Plantain, oil, salt.",
    allergens: "",
    prepNotes: "Fry to order and drain before packing.",
  },
];

const gwarinpaMenu: MenuItemDetails[] = [
  { ...wuseMenu[3], price: 4800, portions: 8 },
  {
    name: "Grilled catfish",
    category: "Grills",
    price: 7500,
    status: "available",
    description: "Whole catfish with pepper relish and onions.",
    station: "Grill",
    prepMinutes: 25,
    portions: 6,
    ingredients: "Catfish, pepper, onion, spices.",
    allergens: "Fish",
    prepNotes: "Brush with relish before serving.",
  },
  {
    name: "Moi moi + pap",
    category: "Breakfast",
    price: 1800,
    status: "available",
    description: "Steamed bean pudding with warm pap.",
    station: "Hot kitchen",
    prepMinutes: 5,
    portions: null,
    ingredients: "Beans, corn, onion, pepper, oil.",
    allergens: "",
    prepNotes: "Pack the moi moi and pap separately.",
  },
];

export function getPreviewMenu(workspaceId: string): VendorMenuItem[] {
  const dishes =
    workspaceId === "restaurant-wuse"
      ? wuseMenu
      : workspaceId === "restaurant-gwarinpa"
        ? gwarinpaMenu
        : [];
  return dishes.map((dish, index) => ({
    ...dish,
    id: workspaceId + "-dish-" + (index + 1),
    version: 1,
  }));
}
