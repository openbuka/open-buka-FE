import type { VendorRole } from "./vendor-auth-types";

export const VENDOR_ORDER_STATUSES = [
  "New",
  "Preparing",
  "Ready",
  "Completed",
] as const;

export type VendorOrderStatus = (typeof VENDOR_ORDER_STATUSES)[number];

export type VendorOrderItem = {
  menuItemId?: string;
  name: string;
  quantity: number;
  lineTotal: number;
};

export type VendorOrderPayment = {
  method?: "Cash" | "Card" | "Transfer";
  paid: boolean;
};

export type VendorOrder = {
  ref: string;
  customer: string;
  dish: string;
  quantity: number;
  channel: "Pickup" | "Delivery" | "Dine-in";
  status: VendorOrderStatus;
  wait: string;
  placedAt?: string;
  placedTime?: string;
  price: number;
  items?: VendorOrderItem[];
  payment?: VendorOrderPayment;
  note?: string;
};

export function canCreateVendorOrder(role: VendorRole): boolean {
  return role === "management" || role === "order-desk";
}

export function canAdvanceVendorOrder(
  role: VendorRole,
  status: VendorOrderStatus,
): boolean {
  return (
    status !== "Completed" &&
    (canCreateVendorOrder(role) ||
      (role === "kitchen" && status === "Preparing"))
  );
}

const outletDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Africa/Lagos",
});
const outletTime = new Intl.DateTimeFormat("en-US", {
  timeZone: "Africa/Lagos",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

export function getVendorOrderDate(
  order: Pick<VendorOrder, "placedAt">,
  fallbackDate: string,
): string {
  const timestamp = Date.parse(order.placedAt ?? "");
  return Number.isFinite(timestamp)
    ? outletDate.format(timestamp)
    : fallbackDate;
}

export function getVendorOrderTime(
  order: Pick<VendorOrder, "placedAt" | "placedTime">,
): string | undefined {
  const timestamp = Date.parse(order.placedAt ?? "");
  return Number.isFinite(timestamp)
    ? outletTime.format(timestamp).replace(/\s+/g, " ")
    : order.placedTime;
}

export function getVendorOrderItems(
  order: VendorOrder,
): readonly VendorOrderItem[] {
  if (order.items?.length) return order.items;
  return [
    { name: order.dish, quantity: order.quantity, lineTotal: order.price },
  ];
}

export function nextVendorOrderStatus(
  status: VendorOrderStatus,
): VendorOrderStatus | null {
  const index = VENDOR_ORDER_STATUSES.indexOf(status);
  return index < 0 ? null : (VENDOR_ORDER_STATUSES[index + 1] ?? null);
}

// Sample times are outlet-local. Resolve their dates once when the session's orders are seeded.
type PreviewOrder = Omit<VendorOrder, "placedAt" | "placedTime"> & {
  time: string;
  daysAgo?: number;
};
const sampleOrders: Readonly<Record<string, readonly PreviewOrder[]>> = {
  "restaurant-wuse": [
    {
      ref: "#1084",
      customer: "Amaka O.",
      dish: "Jollof rice + chicken",
      quantity: 1,
      channel: "Pickup",
      status: "New",
      wait: "2m 14s",
      time: "12:34",
      price: 6500,
      items: [
        { name: "Jollof rice", quantity: 1, lineTotal: 3500 },
        { name: "Grilled chicken", quantity: 1, lineTotal: 3000 },
      ],
      payment: { method: "Card", paid: true },
      note: "Pack the chicken separately, please.",
    },
    {
      ref: "#1087",
      customer: "Tunde A.",
      dish: "Spicy beef shawarma",
      quantity: 1,
      channel: "Delivery",
      status: "Preparing",
      wait: "1m 38s",
      time: "12:28",
      price: 4500,
      payment: { method: "Cash", paid: false },
    },
    {
      ref: "#1091",
      customer: "Hauwa M.",
      dish: "Chicken suya wrap",
      quantity: 2,
      channel: "Dine-in",
      status: "Ready",
      wait: "0m 52s",
      time: "12:21",
      price: 10000,
      payment: { method: "Transfer", paid: true },
    },
    {
      ref: "#1082",
      customer: "Chinwe E.",
      dish: "Ofada rice + ayamase",
      quantity: 2,
      channel: "Pickup",
      status: "Completed",
      wait: "0m",
      time: "11:47",
      price: 10800,
      payment: { method: "Transfer", paid: true },
    },
    {
      ref: "#1081",
      customer: "Musa Y.",
      dish: "Spicy beef shawarma",
      quantity: 2,
      channel: "Delivery",
      status: "Completed",
      wait: "0m",
      time: "11:19",
      price: 9000,
      payment: { method: "Card", paid: true },
    },
    {
      ref: "#1080",
      customer: "Ada O.",
      dish: "Chicken suya wrap",
      quantity: 1,
      channel: "Dine-in",
      status: "Completed",
      wait: "0m",
      time: "10:52",
      price: 5000,
      payment: { method: "Cash", paid: true },
    },
    {
      ref: "#1078",
      customer: "Sade Y.",
      dish: "Jollof rice + chicken",
      quantity: 2,
      channel: "Pickup",
      status: "Completed",
      wait: "0m",
      time: "17:12",
      daysAgo: 1,
      price: 13000,
      payment: { method: "Card", paid: true },
    },
  ],
  "restaurant-gwarinpa": [
    {
      ref: "#2041",
      customer: "Chidi E.",
      dish: "Ofada rice + ayamase",
      quantity: 2,
      channel: "Delivery",
      status: "New",
      wait: "3m 08s",
      time: "12:32",
      price: 9600,
      payment: { method: "Transfer", paid: true },
      note: "Please pack the sauce on the side.",
    },
    {
      ref: "#2044",
      customer: "Zainab I.",
      dish: "Grilled catfish",
      quantity: 1,
      channel: "Dine-in",
      status: "Preparing",
      wait: "5m 26s",
      time: "12:26",
      price: 7500,
      payment: { method: "Card", paid: true },
    },
    {
      ref: "#2048",
      customer: "Bola F.",
      dish: "Moi moi + pap",
      quantity: 2,
      channel: "Pickup",
      status: "Ready",
      wait: "1m 12s",
      time: "12:19",
      price: 3600,
      payment: { method: "Cash", paid: false },
    },
  ],
};

let wuseOrders: readonly PreviewOrder[] | undefined;

function wuseOrderHistory(service: readonly PreviewOrder[]) {
  const history: PreviewOrder[] = [];
  const dailyVolume = [2, 3, 1, 4, 2, 3, 3, 2, 1, 3, 2, 4, 3];
  const times = ["19:15", "16:42", "13:09", "11:26"];
  const methods = ["Transfer", "Card", "Cash"] as const;
  const channels = ["Pickup", "Delivery", "Dine-in"] as const;
  for (let daysAgo = 2; daysAgo <= 56; daysAgo++) {
    const ordersThatDay = dailyVolume[(daysAgo - 2) % dailyVolume.length];
    for (let slot = 0; slot < ordersThatDay; slot++) {
      const index = history.length;
      const meal = service[(index + daysAgo) % 4];
      const portions = (index + slot) % 3 === 0 ? 2 : 1;
      history.push({
        ref: "#" + (1077 - index),
        customer: service[index % service.length].customer,
        daysAgo,
        time: times[slot + times.length - ordersThatDay],
        dish: meal.dish,
        quantity: meal.quantity * portions,
        items: getVendorOrderItems(meal).map((item) => ({
          name: item.name,
          quantity: item.quantity * portions,
          lineTotal: item.lineTotal * portions,
        })),
        price: meal.price * portions,
        channel: channels[(index + daysAgo) % channels.length],
        payment: {
          paid: index % 29 !== 0,
          method: methods[index % methods.length],
        },
        status: "Completed",
        wait: "0m",
      });
    }
  }
  return history;
}

function offsetDate(date: string, days: number) {
  const time = Date.parse(date + "T00:00:00Z") + days * 86_400_000;
  return new Date(time).toISOString().slice(0, 10);
}

export function getPreviewOrders(
  workspaceId: string,
  existing?: VendorOrder[],
  now = new Date(),
): VendorOrder[] {
  if (!Object.hasOwn(sampleOrders, workspaceId) || existing?.length === 0)
    return existing ?? [];
  const service = sampleOrders[workspaceId];
  const templates =
    workspaceId === "restaurant-wuse"
      ? (wuseOrders ??= [...service, ...wuseOrderHistory(service)])
      : service;
  const existingByRef = new Map(existing?.map((order) => [order.ref, order]));
  const missing = templates.filter((template) => {
    const saved = existingByRef.get(template.ref);
    return saved
      ? !saved.placedAt
      : !existing || template.status === "Completed";
  });
  if (!missing.length) return existing ?? [];

  // Upgrades use the original preview day, even when a visitor returns days later.
  let anchor = outletDate.format(now);
  for (const template of templates) {
    const saved = existingByRef.get(template.ref);
    const date = saved && getVendorOrderDate(saved, "");
    if (date) {
      anchor = offsetDate(date, template.daysAgo ?? 0);
      break;
    }
  }
  const seeded = missing.map(({ time, daysAgo = 0, ...order }) => {
    const placedAt = `${offsetDate(anchor, -daysAgo)}T${time}:00+01:00`;
    return {
      ...structuredClone(order),
      placedAt,
      placedTime: getVendorOrderTime({ placedAt }),
    };
  });
  if (!existing) return seeded;
  const additions = new Map(seeded.map((order) => [order.ref, order]));
  const restored = existing.map((order) => {
    const source = additions.get(order.ref);
    if (!source) return order;
    return { ...source, ...order, placedAt: source.placedAt };
  });
  return [
    ...restored,
    ...seeded.filter((order) => !existingByRef.has(order.ref)),
  ];
}
