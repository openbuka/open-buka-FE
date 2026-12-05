import "server-only";
import { requireAdminSession } from "./admin-session";
import { inVendorTransaction, vendorDatabase } from "./vendor-database";
import { menuAvailability, type VendorMenuItem } from "./vendor-menu";
import { getVendorOrderDate, type VendorOrderStatus } from "./vendor-orders";

export type AdminInsightDay = {
  date: string;
  orders: number;
  orderValue: number;
  registrations: number;
  reviews: number;
};

// Both public pickup and the order desk issue receipts. Preview tickets share
// the orders array, but have no receipt. Order references are local to an outlet.
const dailyOrders = `
  WITH receipts AS MATERIALIZED (
    SELECT DISTINCT s.slug, r.value ->> 1 AS ref
    FROM storefronts s, json_each(s.receipts) r
    WHERE r.type = 'array' AND (
      instr(r.value ->> 0, s.workspace || '/') = 1 OR
      instr(r.value ->> 0, 'pickup/') = 1
    )
  )
  SELECT date(o.value ->> 'placedAt', '+1 hour') AS day,
         o.value ->> 'status' AS status, COUNT(*) AS orders,
         SUM(o.value ->> 'price') AS orderValue
  FROM storefronts s
  CROSS JOIN json_each(s.orders) o
  CROSS JOIN receipts r
  WHERE s.receipts <> '[]' AND o.type = 'object' AND day BETWEEN ? AND ?
    AND r.slug = s.slug AND r.ref = o.value ->> 'ref'
  GROUP BY day, status`;

const stockTotals = `
  WITH balances AS (
    SELECT i.reorderMilli, COALESCE(SUM(m.deltaMilli), 0) AS onHand
    FROM stock_items i LEFT JOIN stock_movements m ON m.outlet = i.outlet AND m.itemId = i.id
    GROUP BY i.outlet, i.id
  )
  SELECT COUNT(*) AS items,
         COUNT(*) FILTER (WHERE onHand > 0 AND onHand <= reorderMilli) AS low,
         COUNT(*) FILTER (WHERE onHand = 0) AS empty
  FROM balances`;

export async function getAdminInsights(days: 7 | 30 = 30) {
  await requireAdminSession();
  return inVendorTransaction(() => {
    const db = vendorDatabase();
    const today = getVendorOrderDate(
      { placedAt: new Date().toISOString() },
      "",
    );
    const last = Date.parse(today + "T00:00:00Z");
    const daily: AdminInsightDay[] = Array.from({ length: days }, (_, i) => ({
      date: new Date(last - (days - i - 1) * 86_400_000)
        .toISOString()
        .slice(0, 10),
      orders: 0,
      orderValue: 0,
      registrations: 0,
      reviews: 0,
    }));
    const byDay = new Map(daily.map((day) => [day.date, day]));
    const comparisonStart = new Date(last - (days * 2 - 1) * 86_400_000)
      .toISOString()
      .slice(0, 10);
    const previous = { orderCount: 0, orderValue: 0, registrations: 0 };
    const orderStatuses: Record<VendorOrderStatus, number> = {
      New: 0,
      Preparing: 0,
      Ready: 0,
      Completed: 0,
    };
    let orderCount = 0;
    let orderValue = 0;
    for (const row of db.prepare(dailyOrders).all(comparisonStart, today)) {
      const day = byDay.get(String(row.day));
      const count = Number(row.orders);
      const value = Number(row.orderValue);
      if (!day) {
        previous.orderCount += count;
        previous.orderValue += value;
        continue;
      }
      day.orders += count;
      day.orderValue += value;
      orderCount += count;
      orderValue += value;
      if (Object.hasOwn(orderStatuses, String(row.status))) {
        orderStatuses[row.status as VendorOrderStatus] += count;
      }
    }
    const activity = db.prepare(`
      SELECT date(createdAt, '+1 hour') AS day,
             COUNT(*) FILTER (WHERE toStatus = 'submitted') AS registrations,
             COUNT(*) FILTER (WHERE actor IS NOT NULL) AS reviews
      FROM application_events WHERE day BETWEEN ? AND ? GROUP BY day`);
    for (const row of activity.all(comparisonStart, today)) {
      const day = byDay.get(String(row.day));
      if (day) {
        day.registrations = Number(row.registrations);
        day.reviews = Number(row.reviews);
      } else {
        previous.registrations += Number(row.registrations);
      }
    }
    const stock = db.prepare(stockTotals).get()!;
    // Public storefronts show every non-archived dish, even outside opening
    // hours. Only availability and whether a dish has portions affect this count.
    const menu = db.prepare(`
      SELECT dish.value ->> 'status' AS status,
             CASE WHEN dish.value ->> 'portions' = 0 THEN 0 END AS portions,
             COUNT(*) AS dishes
      FROM storefronts s, json_each(s.menu) dish
      WHERE s.published = 1 AND dish.type = 'object'
      GROUP BY status, portions`);
    let publishedDishCount = 0;
    let availableDishCount = 0;
    for (const row of menu.all()) {
      const availability = menuAvailability({
        status: row.status as VendorMenuItem["status"],
        portions: row.portions === 0 ? 0 : null,
      });
      if (availability === "Archived") continue;
      publishedDishCount += Number(row.dishes);
      if (availability === "Available")
        availableDishCount += Number(row.dishes);
    }
    const partners = db
      .prepare(
        `
      SELECT COUNT(*) FILTER (WHERE kind = 'supplier') AS suppliers,
             COUNT(*) FILTER (WHERE kind = 'resale') AS resale
      FROM supply_partners WHERE archived = 0`,
      )
      .get()!;
    const supplierCount = Number(partners.suppliers);
    const resalePartnerCount = Number(partners.resale);
    return {
      daily,
      previous,
      orderCount,
      orderValue,
      orderStatuses,
      publishedDishCount,
      availableDishCount,
      stockItemCount: Number(stock.items),
      lowStockCount: Number(stock.low),
      outOfStockCount: Number(stock.empty),
      supplierCount,
      resalePartnerCount,
      activePartnerCount: supplierCount + resalePartnerCount,
    };
  }, true);
}

export type AdminInsights = Awaited<ReturnType<typeof getAdminInsights>>;
