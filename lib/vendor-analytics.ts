import { formatCalendarDate, formatCalendarDateRange } from "./calendar-date";
import {
  getVendorOrderDate,
  getVendorOrderItems,
  VENDOR_ORDER_STATUSES,
  type VendorOrder,
  type VendorOrderStatus,
} from "./vendor-orders";

type Channel = VendorOrder["channel"];
export const ANALYTICS_CHANNELS = [
  "Delivery",
  "Pickup",
  "Dine-in",
] as const satisfies readonly Channel[];
export type AnalyticsChannel = "All" | Channel;
const paymentStatuses = ["Paid", "Unpaid", "Unknown"] as const;
type PaymentStatus = (typeof paymentStatuses)[number];
const paymentMethods = ["Cash", "Card", "Transfer", "Unspecified"] as const;
type PaymentMethod = (typeof paymentMethods)[number];

type OrderAmounts = { orders: number; orderValue: number };
type ItemSales = { name: string; quantity: number; orderValue: number };
type DayChannel = OrderAmounts & {
  channel: Channel;
  statuses: Partial<Record<VendorOrderStatus, OrderAmounts>>;
  payments: Partial<Record<PaymentStatus, OrderAmounts>>;
  paymentMethods: Partial<Record<PaymentMethod, OrderAmounts>>;
  items: ItemSales[];
};
export type AnalyticsDay = { date: string; channels: DayChannel[] };
export type AnalyticsRange = { start: string; end: string };
export type AnalyticsTotals = OrderAmounts & {
  collected: number;
  averageOrderValue: number | null;
};
export type AnalyticsBucket = AnalyticsRange & {
  label: string;
  previousStart: string;
  previousEnd: string;
  current: AnalyticsTotals;
  previous: AnalyticsTotals;
};
type BucketUnit = "day" | "week" | "month" | "year";
export type AnalyticsReport = {
  range: AnalyticsRange;
  previousRange: AnalyticsRange;
  current: AnalyticsTotals;
  previous: AnalyticsTotals;
  bucketUnit: BucketUnit;
  buckets: AnalyticsBucket[];
  channels: (OrderAmounts & { channel: Channel })[];
  items: ItemSales[];
  statuses: (OrderAmounts & { status: VendorOrderStatus })[];
  payments: (OrderAmounts & { status: PaymentStatus })[];
  paymentMethods: (OrderAmounts & { method: PaymentMethod })[];
};

function amounts(): OrderAmounts {
  return { orders: 0, orderValue: 0 };
}

function addAmounts(to: OrderAmounts, from: OrderAmounts) {
  to.orders += from.orders;
  to.orderValue += from.orderValue;
}

function addItem(items: Map<string, ItemSales>, item: ItemSales) {
  const name = item.name.trim().replace(/\s+/g, " ");
  const key = name.normalize("NFC").toLowerCase();
  const current = items.get(key);
  if (current) {
    current.quantity += item.quantity;
    current.orderValue += item.orderValue;
  } else {
    items.set(key, { ...item, name });
  }
}

// Aggregate before crossing the server/client boundary, including for finance-only workspaces.
export function buildAnalyticsDays(
  orders: readonly VendorOrder[],
  fallbackDate: string,
): AnalyticsDay[] {
  type Group = Omit<DayChannel, "items"> & { items: Map<string, ItemSales> };
  const dates = new Map<string, Map<Channel, Group>>();
  for (const order of orders) {
    const date = getVendorOrderDate(order, fallbackDate);
    if (!date) continue;
    let channels = dates.get(date);
    if (!channels) {
      channels = new Map();
      dates.set(date, channels);
    }
    let group = channels.get(order.channel);
    if (!group) {
      group = {
        channel: order.channel,
        ...amounts(),
        statuses: {},
        payments: {},
        paymentMethods: {},
        items: new Map(),
      };
      channels.set(order.channel, group);
    }
    const ticket = { orders: 1, orderValue: order.price };
    addAmounts(group, ticket);
    addAmounts((group.statuses[order.status] ??= amounts()), ticket);
    const paid = order.payment?.paid;
    const payment =
      paid === true ? "Paid" : paid === false ? "Unpaid" : "Unknown";
    addAmounts((group.payments[payment] ??= amounts()), ticket);
    if (paid) {
      const method = order.payment?.method ?? "Unspecified";
      addAmounts((group.paymentMethods[method] ??= amounts()), ticket);
    }
    for (const item of getVendorOrderItems(order)) {
      addItem(group.items, {
        name: item.name,
        quantity: item.quantity,
        orderValue: item.lineTotal,
      });
    }
  }
  return Array.from(dates, ([date, channels]) => ({
    date,
    channels: Array.from(channels.values(), (group) => ({
      ...group,
      items: Array.from(group.items.values()),
    })),
  })).sort((a, b) => a.date.localeCompare(b.date));
}

const dayMs = 86_400_000;
const dayNumber = (iso: string) => Date.parse(iso + "T00:00:00Z") / dayMs;
const isoDay = (n: number) => new Date(n * dayMs).toISOString().slice(0, 10);

function emptyTotals(): AnalyticsTotals {
  return { ...amounts(), collected: 0, averageOrderValue: null };
}
function addTotals(to: AnalyticsTotals, group: DayChannel) {
  addAmounts(to, group);
  to.collected += group.payments.Paid?.orderValue ?? 0;
  to.averageOrderValue = to.orders ? to.orderValue / to.orders : null;
}

function nextBucketDay(start: number, unit: BucketUnit) {
  if (unit === "day") return start + 1;
  if (unit === "week") return start + 7;
  const day = new Date(start * dayMs);
  if (unit === "month") day.setUTCMonth(day.getUTCMonth() + 1, 1);
  else day.setUTCFullYear(day.getUTCFullYear() + 1, 0, 1);
  return day.getTime() / dayMs;
}

function bucketLabel(
  start: string,
  end: string,
  unit: BucketUnit,
  crossYear: boolean,
) {
  const [day, month, year] = formatCalendarDate(start).split(" ");
  if (unit === "day") return day + " " + month;
  if (unit === "month") return crossYear ? month + " " + year : month;
  if (unit === "year") return year;
  return formatCalendarDateRange(start, end).replace(/ \d{4}$/, "");
}

export function buildAnalyticsReport(
  days: readonly AnalyticsDay[],
  range: AnalyticsRange,
  channel: AnalyticsChannel = "All",
  grouping?: BucketUnit,
): AnalyticsReport {
  const first = dayNumber(range.start);
  const last = dayNumber(range.end);
  const span = last - first + 1;
  if (!Number.isFinite(span) || span < 1)
    throw new RangeError("Invalid analytics date range");
  const previousRange = { start: isoDay(first - span), end: isoDay(first - 1) };
  const bucketUnit =
    grouping ??
    (span <= 14 ? "day" : span <= 84 ? "week" : span <= 731 ? "month" : "year");
  const buckets: AnalyticsBucket[] = [];
  const crossYear = range.start.slice(0, 4) !== range.end.slice(0, 4);
  for (let cursor = first; cursor <= last;) {
    const endDay = Math.min(last, nextBucketDay(cursor, bucketUnit) - 1);
    const start = isoDay(cursor);
    const end = isoDay(endDay);
    buckets.push({
      start,
      end,
      label: bucketLabel(start, end, bucketUnit, crossYear),
      previousStart: isoDay(cursor - span),
      previousEnd: isoDay(endDay - span),
      current: emptyTotals(),
      previous: emptyTotals(),
    });
    cursor = endDay + 1;
  }

  const current = emptyTotals();
  const previous = emptyTotals();
  const channels = ANALYTICS_CHANNELS.filter(
    (key) => channel === "All" || channel === key,
  ).map((channel) => ({ channel, ...amounts() }));
  const statuses = VENDOR_ORDER_STATUSES.map((status) => ({
    status,
    ...amounts(),
  }));
  const payments = paymentStatuses.map((status) => ({ status, ...amounts() }));
  const collectedByMethod = paymentMethods.map((method) => ({
    method,
    ...amounts(),
  }));
  const items = new Map<string, ItemSales>();
  for (const day of days) {
    if (day.date < previousRange.start || day.date > range.end) continue;
    const prior = day.date < range.start;
    const bucket = buckets.find(
      (b) => day.date <= (prior ? b.previousEnd : b.end),
    );
    if (!bucket) continue;
    for (const group of day.channels) {
      if (channel !== "All" && channel !== group.channel) continue;
      addTotals(prior ? previous : current, group);
      addTotals(prior ? bucket.previous : bucket.current, group);
      if (prior) continue;
      const channelRow = channels.find((row) => row.channel === group.channel);
      if (channelRow) addAmounts(channelRow, group);
      for (const row of statuses) {
        const value = group.statuses[row.status];
        if (value) addAmounts(row, value);
      }
      for (const row of payments) {
        const value = group.payments[row.status];
        if (value) addAmounts(row, value);
      }
      for (const row of collectedByMethod) {
        const value = group.paymentMethods[row.method];
        if (value) addAmounts(row, value);
      }
      for (const item of group.items) addItem(items, item);
    }
  }
  return {
    range,
    previousRange,
    bucketUnit,
    buckets,
    current,
    previous,
    channels,
    statuses,
    payments,
    paymentMethods: collectedByMethod,
    items: Array.from(items.values()).sort(
      (a, b) =>
        b.orderValue - a.orderValue ||
        b.quantity - a.quantity ||
        a.name.localeCompare(b.name, "en"),
    ),
  };
}
