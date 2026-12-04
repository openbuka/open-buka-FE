"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { Banknote, ReceiptText, ShoppingBag, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WorkspaceCard } from "@/components/workspace/records";
import { naira } from "@/data/catalog";
import { formatCalendarDateRange } from "@/lib/calendar-date";
import { presetPeriod } from "@/lib/reporting-period";
import {
  buildAnalyticsReport,
  type AnalyticsDay,
  type AnalyticsReport,
  type AnalyticsTotals,
} from "@/lib/vendor-analytics";
import { axisTicks } from "./chart-scale";
import styles from "./performance.module.css";

const assetDirectory = "/images/vendor-performance";

const metricCards = [
  { key: "orderValue", label: "Order value", Icon: ReceiptText },
  { key: "collected", label: "Collected", Icon: Wallet },
  { key: "orders", label: "Orders placed", Icon: ShoppingBag },
  { key: "averageOrderValue", label: "Average order value", Icon: Banknote },
] as const;
const integers = new Intl.NumberFormat("en-NG");
const percent = new Intl.NumberFormat("en-NG", {
  style: "percent",
  maximumFractionDigits: 1,
});
const axisFormatter = new Intl.NumberFormat("en-NG", {
  notation: "compact",
  maximumFractionDigits: 1,
});

function metricValue(key: keyof AnalyticsTotals, value: number | null) {
  if (value === null) return "—";
  return key === "orders" ? integers.format(value) : naira(value);
}

export function VendorMetricCards({
  report,
  comparisonLabel = "previous period",
}: {
  report: AnalyticsReport;
  comparisonLabel?: string;
}) {
  return (
    <section className={styles.metricsRegion} aria-label="Outlet performance">
      <div className={styles.metrics}>
        {metricCards.map(({ key, label, Icon }) => {
          const value = report.current[key];
          const previous = report.previous[key];
          const delta =
            value !== null && previous !== null && previous > 0
              ? (value - previous) / previous
              : null;
          let comparison = `Previously ${metricValue(key, previous)}`;
          if (value === null) comparison = "No orders in this period";
          else if (!report.previous.orders)
            comparison = "No orders in prior period";
          else if (value === previous)
            comparison = `No change vs ${comparisonLabel}`;
          else if (delta !== null) {
            const size =
              Math.abs(delta) < 0.001
                ? "<0.1%"
                : percent.format(Math.abs(delta));
            comparison = `${delta > 0 ? "↑" : "↓"} ${size} vs ${comparisonLabel}`;
          }
          const amounts = report.buckets.map((bucket) => bucket.current[key]);
          const peak = Math.max(0, ...amounts.map((n) => n ?? 0));
          return (
            <WorkspaceCard
              className={styles.metric}
              data-metric={key}
              key={key}
            >
              <dl className={styles.metricBody}>
                <dt>
                  <span className={styles.metricIcon}>
                    <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  {label}
                </dt>
                <dd className={styles.value}>
                  <span>{metricValue(key, value)}</span>
                  {amounts.length > 1 && peak > 0 && (
                    <span className={styles.sparkline} aria-hidden="true">
                      {amounts.map((n, i) => (
                        <i
                          key={report.buckets[i].start}
                          style={{ height: `${(100 * (n ?? 0)) / peak}%` }}
                        />
                      ))}
                    </span>
                  )}
                </dd>
                <dd
                  className={styles.note}
                  data-delta={delta !== null ? Math.sign(delta) : 0}
                  title={`${formatCalendarDateRange(report.previousRange.start, report.previousRange.end)} · ${metricValue(key, previous)}`}
                >
                  {comparison}
                </dd>
              </dl>
            </WorkspaceCard>
          );
        })}
      </div>
    </section>
  );
}

const periods = {
  "This week": { preset: "Week", unit: "day", frequency: "Daily" },
  "This month": { preset: "Month", unit: "week", frequency: "Weekly" },
  "This year": { preset: "Year", unit: "month", frequency: "Monthly" },
} as const;
type Period = keyof typeof periods;

export function VendorSalesChart({
  days,
  today,
}: {
  days: AnalyticsDay[];
  today: string;
}) {
  const [period, setPeriod] = useState<Period>("This week");
  const [selected, setSelected] = useState<number | null>(null);
  const { preset, unit, frequency } = periods[period];
  const report = useMemo(
    () => buildAnalyticsReport(days, presetPeriod(preset, today), "All", unit),
    [days, preset, unit, today],
  );
  const selectedIndex = selected ?? report.buckets.length - 1;
  const maximum = Math.max(
    ...report.buckets.map((bucket) => bucket.current.orderValue),
  );
  const ticks = axisTicks(maximum).reverse();
  const ceiling = ticks[0];

  return (
    <WorkspaceCard className={styles.chart}>
      <div className={styles.chartHeading}>
        <div className={styles.titleGroup}>
          <span className={styles.chartIcon}>
            <Image
              src={`${assetDirectory}/chart-icon.svg`}
              alt=""
              width={28}
              height={28}
            />
          </span>
          <div>
            <h2>Sales overview</h2>
            <p>
              {formatCalendarDateRange(report.range.start, report.range.end)}
            </p>
          </div>
        </div>
        <div className={styles.periods} role="group" aria-label="Sales period">
          {(Object.keys(periods) as Period[]).map((option) => (
            <Button
              variant="plain"
              type="button"
              key={option}
              aria-pressed={period === option}
              onClick={() => {
                setPeriod(option);
                setSelected(null);
              }}
            >
              {option}
            </Button>
          ))}
        </div>
      </div>
      {report.current.orders === 0 ? (
        <div className={styles.chartEmpty} role="status">
          No orders placed {period.toLowerCase()}
        </div>
      ) : (
        <div className={styles.plot} data-year={period === "This year"}>
          <div className={styles.scale} aria-hidden="true">
            {ticks.map((tick) => (
              <div className={styles.gridLine} key={tick}>
                <span>₦{axisFormatter.format(tick).toLowerCase()}</span>
              </div>
            ))}
          </div>
          <ol
            className={styles.bars}
            aria-label={`${frequency} order value, ${period.toLowerCase()}`}
          >
            {report.buckets.map((bucket, index) => {
              const label = bucket.label;
              const sales = bucket.current.orderValue;
              const active = index === selectedIndex;
              return (
                <li key={bucket.start}>
                  <button
                    type="button"
                    aria-label={`${formatCalendarDateRange(bucket.start, bucket.end)}, ${naira(sales)} in order value`}
                    aria-pressed={active}
                    onPointerEnter={(event) => {
                      if (event.pointerType === "mouse") setSelected(index);
                    }}
                    onFocus={() => setSelected(index)}
                    onClick={() => setSelected(index)}
                  >
                    <span
                      className={styles.bar}
                      style={{
                        height: `${(sales / ceiling) * 100}%`,
                      }}
                    >
                      {active && (
                        <span className={styles.callout} aria-hidden="true">
                          {naira(sales)}
                        </span>
                      )}
                    </span>
                    <span className={styles.axisLabel} aria-hidden="true">
                      {label}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </WorkspaceCard>
  );
}
