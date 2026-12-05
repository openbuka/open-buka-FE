import Link from "next/link";
import {
  Banknote,
  ClipboardList,
  ReceiptText,
  ShoppingBag,
} from "lucide-react";
import { naira } from "@/data/catalog";
import type { AdminInsights } from "@/lib/admin-insights";
import { VENDOR_ORDER_STATUSES } from "@/lib/vendor-orders";
import { PlatformActivityChart } from "./platform-activity-chart";
import styles from "./dashboard.module.css";

const number = new Intl.NumberFormat("en-NG");

function periodChange(
  current: number | null,
  previous: number | null,
  currency = false,
) {
  if (current === null || previous === null) return "No comparison available";
  const delta = Math.round(current) - Math.round(previous);
  if (delta === 0) return "No change";
  const amount = currency
    ? naira(Math.abs(delta))
    : number.format(Math.abs(delta));
  return `${amount} ${delta > 0 ? "higher" : "lower"}`;
}

export function MarketplaceOverview({
  insights,
  period,
}: {
  insights: AdminInsights;
  period: 7 | 30;
}) {
  const { daily, orderCount, orderValue, orderStatuses, previous } = insights;
  const registrations = daily.reduce((sum, day) => sum + day.registrations, 0);
  const average = orderCount ? orderValue / orderCount : null;
  const priorAverage = previous.orderCount
    ? previous.orderValue / previous.orderCount
    : null;
  const metrics = [
    {
      label: "Orders placed",
      value: number.format(orderCount),
      change: periodChange(orderCount, previous.orderCount),
      icon: ShoppingBag,
      tone: "navy",
    },
    {
      label: "Order value",
      value: naira(orderValue),
      change: periodChange(orderValue, previous.orderValue, true),
      icon: Banknote,
      tone: "green",
    },
    {
      label: "Average order value",
      value: average === null ? "—" : naira(average),
      change: periodChange(average, priorAverage, true),
      icon: ReceiptText,
      tone: "blue",
    },
    {
      label: "Applications submitted",
      value: number.format(registrations),
      change: periodChange(registrations, previous.registrations),
      icon: ClipboardList,
      tone: "orange",
    },
  ];

  return (
    <section className={styles.overview} aria-labelledby="marketplace-heading">
      <header className={styles.sectionHead}>
        <div>
          <h2 className={styles.sectionTitle} id="marketplace-heading">
            Marketplace overview
          </h2>
          <p className={styles.context}>
            Compared with the previous {period} days. Order values include
            unpaid orders.
          </p>
        </div>
        <nav className={styles.period} aria-label="Reporting period">
          {([7, 30] as const).map((days) => (
            <Link
              key={days}
              href={{ pathname: "/admin/dashboard", query: { days } }}
              scroll={false}
              aria-current={days === period ? "true" : undefined}
            >
              {days} days
            </Link>
          ))}
        </nav>
      </header>
      <dl className={styles.metrics}>
        {metrics.map(({ label, value, change, icon: Icon, tone }) => (
          <div className={styles.metric} key={label} data-tone={tone}>
            <dt>
              <span className={styles.metricIcon}>
                <Icon size={16} aria-hidden="true" />
              </span>
              {label}
            </dt>
            <dd>
              <strong>{value}</strong>
              <small>{change}</small>
            </dd>
          </div>
        ))}
      </dl>
      <div className={styles.charts}>
        <PlatformActivityChart days={daily} />
        <section
          className={styles.fulfilment}
          aria-labelledby="fulfilment-heading"
        >
          <header>
            <h2 id="fulfilment-heading">Order fulfilment</h2>
            <p>Current stage of orders placed in this period.</p>
          </header>
          <dl className={styles.stages}>
            {VENDOR_ORDER_STATUSES.map((status) => (
              <div key={status} data-stage={status}>
                <dt>{status}</dt>
                <dd>{orderStatuses[status].toLocaleString("en-NG")}</dd>
                <dd className={styles.track} aria-hidden="true">
                  <span
                    style={{
                      width: `${orderCount ? (orderStatuses[status] / orderCount) * 100 : 0}%`,
                    }}
                  />
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </section>
  );
}
