"use client";

import { useState } from "react";
import { ChevronDown, Table2 } from "lucide-react";
import { WorkspaceCard } from "@/components/workspace/records";
import { axisTicks } from "@/components/vendor/chart-scale";
import { naira } from "@/data/catalog";
import type { AdminInsightDay } from "@/lib/admin-insights";
import {
  formatCalendarDate,
  formatCalendarDateRange,
} from "@/lib/calendar-date";
import styles from "./platform-activity-chart.module.css";

const series = [
  { key: "orders", label: "Orders" },
  { key: "registrations", label: "Applications submitted" },
  { key: "reviews", label: "Review actions" },
  { key: "orderValue", label: "Order value" },
] as const;

type Metric = (typeof series)[number]["key"];
const countFormat = new Intl.NumberFormat("en-NG");
const compactFormat = new Intl.NumberFormat("en-NG", { notation: "compact" });

function formatValue(metric: Metric, value: number) {
  return metric === "orderValue" ? naira(value) : countFormat.format(value);
}

function axisDate(date: string) {
  return formatCalendarDate(date).split(" ").slice(0, 2).join(" ");
}

function displayTick(index: number, length: number, count: number) {
  const step = (length - 1) / Math.max(1, count - 1);
  return (
    length <= count || Math.round(Math.round(index / step) * step) === index
  );
}

export function PlatformActivityChart({
  days,
}: {
  days: readonly AdminInsightDay[];
}) {
  const [choice, setChoice] = useState<Metric>();
  const totals = series.map(({ key, label }) => ({
    key,
    label,
    total: days.reduce((sum, day) => sum + day[key], 0),
  }));
  const selected =
    totals.find(({ key }) => key === choice) ??
    totals.find(({ total }) => total > 0) ??
    totals[0];
  const metric = selected.key;
  const ticks = axisTicks(Math.max(0, ...days.map((day) => day[metric])));
  const ceiling = ticks[ticks.length - 1];
  const range = days.length
    ? formatCalendarDateRange(days[0].date, days[days.length - 1].date)
    : "";

  return (
    <WorkspaceCard className={styles.card}>
      <header className={styles.header}>
        <h2>Marketplace activity</h2>
        {range && <p>{range} · Lagos time</p>}
      </header>
      <div className={styles.series} role="group" aria-label="Activity metric">
        {totals.map(({ key, label, total }) => (
          <button
            key={key}
            type="button"
            aria-pressed={key === metric}
            data-metric={key}
            onClick={() => setChoice(key)}
          >
            <span>{label}</span>
            <strong>{formatValue(key, total)}</strong>
          </button>
        ))}
      </div>
      <div className={styles.plotWrap} data-metric={metric}>
        <div
          className={styles.plot}
          role="img"
          aria-label={`${selected.label} by day, ${range || "no dates available"}. Total ${formatValue(metric, selected.total)}. Exact figures are available under Daily values.`}
        >
          {ticks.map((tick) => (
            <div
              key={tick}
              className={styles.gridline}
              style={{ bottom: `${(100 * tick) / ceiling}%` }}
              aria-hidden="true"
            >
              <span>
                {metric === "orderValue" && "₦"}
                {compactFormat.format(tick)}
              </span>
            </div>
          ))}
          <div className={styles.bars} aria-hidden="true">
            {days.map((day, i) => (
              <div
                key={day.date}
                className={styles.column}
                title={`${formatCalendarDate(day.date)} · ${selected.label}: ${formatValue(metric, day[metric])}`}
              >
                <div
                  className={styles.bar}
                  style={{ height: `${(100 * day[metric]) / ceiling}%` }}
                />
                {displayTick(i, days.length, 7) && (
                  <span
                    className={styles.tick}
                    data-narrow={displayTick(i, days.length, 3)}
                  >
                    {axisDate(day.date)}
                  </span>
                )}
              </div>
            ))}
          </div>
          {selected.total === 0 && (
            <span className={styles.zero} aria-hidden="true">
              {metric === "orderValue"
                ? `Total order value for this period is ${naira(0)}.`
                : `No ${selected.label.toLowerCase()} recorded in this period.`}
            </span>
          )}
        </div>
      </div>
      <details className={styles.details}>
        <summary>
          <Table2 size={15} aria-hidden="true" /> Daily values{" "}
          <ChevronDown size={14} aria-hidden="true" />
        </summary>
        {days.length ? (
          <div
            className={styles.scroll}
            role="region"
            aria-label="Daily marketplace activity"
            tabIndex={0}
          >
            <table>
              <caption className="sr-only">
                Daily activity, {range}, Lagos time
              </caption>
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  {series.map(({ key, label }) => (
                    <th key={key} scope="col">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {days.map((day) => (
                  <tr key={day.date}>
                    <th scope="row">{formatCalendarDate(day.date)}</th>
                    {series.map(({ key }) => (
                      <td key={key}>{formatValue(key, day[key])}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p>No daily records are available.</p>
        )}
      </details>
    </WorkspaceCard>
  );
}
