"use client";

import { useState } from "react";
import { ChartColumn, Table2 } from "lucide-react";
import { NativeSelect } from "@/components/ui/native-select";
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  WorkspaceButton,
  WorkspaceCard,
  WorkspaceTable,
} from "@/components/workspace/records";
import { naira } from "@/data/catalog";
import { formatCalendarDateRange } from "@/lib/calendar-date";
import type { AnalyticsBucket, AnalyticsReport } from "@/lib/vendor-analytics";
import { axisTicks } from "./chart-scale";
import styles from "./analytics-trend.module.css";

const metrics = {
  orderValue: "Order value",
  orders: "Orders",
  collected: "Collected payments",
};
type Metric = keyof typeof metrics;
const frequency = {
  day: "Daily",
  week: "Weekly",
  month: "Monthly",
  year: "Yearly",
};
const compact = new Intl.NumberFormat("en-NG", {
  notation: "compact",
  maximumFractionDigits: 1,
});
const integers = new Intl.NumberFormat("en-NG");

function formatValue(metric: Metric, value: number) {
  return metric === "orders" ? integers.format(value) : naira(value);
}

function intervalLabel(bucket: AnalyticsBucket, previous = false) {
  return previous
    ? formatCalendarDateRange(bucket.previousStart, bucket.previousEnd)
    : formatCalendarDateRange(bucket.start, bucket.end);
}

function visibleTick(index: number, total: number, limit: number) {
  if (total <= limit || index === total - 1) return true;
  const stride = Math.ceil((total - 1) / (limit - 1));
  return index % stride === 0 && total - 1 - index >= stride / 2;
}

function TrendPlot({
  buckets,
  metric,
}: {
  buckets: AnalyticsBucket[];
  metric: Metric;
}) {
  const [selected, setSelected] = useState("");
  const active =
    buckets.find((bucket) => bucket.start === selected) ??
    buckets[buckets.length - 1];
  const maximum = buckets.reduce(
    (max, bucket) =>
      Math.max(max, bucket.current[metric], bucket.previous[metric]),
    0,
  );
  const ticks = axisTicks(maximum);
  const ceiling = ticks[ticks.length - 1];
  return (
    <>
      <div className={styles.legend} aria-hidden="true">
        <span>
          <i />
          Selected period
        </span>
        <span>
          <i />
          Previous period
        </span>
      </div>
      <div className={styles.plot}>
        <div className={styles.axis} aria-hidden="true">
          {ticks.map((tick) => (
            <span key={tick} style={{ bottom: `${(100 * tick) / ceiling}%` }}>
              {metric === "orders" ? "" : "₦"}
              {compact.format(tick)}
            </span>
          ))}
        </div>
        <div
          className={styles.graph}
          role="group"
          aria-label={`${metrics[metric]} by interval`}
        >
          {ticks.map((tick) => (
            <i
              aria-hidden="true"
              key={tick}
              className={styles.gridline}
              style={{ bottom: `${(100 * tick) / ceiling}%` }}
            />
          ))}
          <div className={styles.columns}>
            {buckets.map((bucket, index) => {
              const value = bucket.current[metric];
              const previous = bucket.previous[metric];
              const description = `${intervalLabel(bucket)}, ${formatValue(metric, value)}. Previous period, ${intervalLabel(bucket, true)}, ${formatValue(metric, previous)}.`;
              return (
                <button
                  key={bucket.start}
                  type="button"
                  className={styles.column}
                  aria-label={description}
                  title={description}
                  aria-pressed={bucket.start === active.start}
                  onPointerEnter={(event) => {
                    if (event.pointerType === "mouse")
                      setSelected(bucket.start);
                  }}
                  onClick={() => setSelected(bucket.start)}
                  onFocus={() => setSelected(bucket.start)}
                >
                  <span className={styles.pair} aria-hidden="true">
                    <span
                      className={styles.current}
                      style={{ height: `${(100 * value) / ceiling}%` }}
                    />
                    <span
                      className={styles.previous}
                      style={{ height: `${(100 * previous) / ceiling}%` }}
                    />
                  </span>
                  <span
                    aria-hidden="true"
                    className={styles.tick}
                    data-wide={visibleTick(index, buckets.length, 7)}
                    data-narrow={visibleTick(index, buckets.length, 3)}
                  >
                    {bucket.label}
                  </span>
                </button>
              );
            })}
          </div>
          {maximum === 0 && (
            <span className={styles.zero}>
              {metric === "collected"
                ? "No collected payments in either period."
                : "Order value is zero in both periods."}
            </span>
          )}
        </div>
      </div>
      <div className={styles.readout}>
        <div>
          <span>
            <span className="sr-only">Selected interval, </span>
            {intervalLabel(active)}
          </span>
          <strong>{formatValue(metric, active.current[metric])}</strong>
        </div>
        <div>
          <span>
            <span className="sr-only">Previous interval, </span>
            {intervalLabel(active, true)}
          </span>
          <strong>{formatValue(metric, active.previous[metric])}</strong>
        </div>
      </div>
    </>
  );
}

export function AnalyticsTrend({ report }: { report: AnalyticsReport }) {
  const [metric, setMetric] = useState<Metric>("orderValue");
  const [table, setTable] = useState(false);
  const hasOrders = report.current.orders > 0 || report.previous.orders > 0;
  return (
    <WorkspaceCard className={styles.card}>
      <header className={styles.header}>
        <div>
          <h3>Sales trend</h3>
          <p>{frequency[report.bucketUnit]} totals</p>
        </div>
        <NativeSelect
          size="sm"
          wrapperClassName={styles.select}
          aria-label="Trend metric"
          value={metric}
          onChange={(event) => setMetric(event.target.value as Metric)}
        >
          {Object.entries(metrics).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </NativeSelect>
      </header>
      {hasOrders ? (
        <>
          {table ? (
            <div className={styles.table}>
              <WorkspaceTable
                caption={`${metrics[metric]} by reporting interval`}
              >
                <TableHeader>
                  <TableRow>
                    <TableHead scope="col">Selected period</TableHead>
                    <TableHead scope="col">Previous period</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {report.buckets.map((bucket) => (
                    <TableRow key={bucket.start}>
                      <TableHead scope="row">
                        <span>{intervalLabel(bucket)}</span>
                        <strong>
                          {formatValue(metric, bucket.current[metric])}
                        </strong>
                      </TableHead>
                      <TableCell>
                        <span>{intervalLabel(bucket, true)}</span>
                        <strong>
                          {formatValue(metric, bucket.previous[metric])}
                        </strong>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </WorkspaceTable>
            </div>
          ) : (
            <TrendPlot buckets={report.buckets} metric={metric} />
          )}
          <div className={styles.footer}>
            <WorkspaceButton variant="quiet" onClick={() => setTable(!table)}>
              {table ? (
                <ChartColumn size={15} aria-hidden="true" />
              ) : (
                <Table2 size={15} aria-hidden="true" />
              )}
              {table ? "View chart" : "View data table"}
            </WorkspaceButton>
          </div>
        </>
      ) : (
        <div className={styles.empty}>
          <ChartColumn size={24} strokeWidth={1.5} aria-hidden="true" />
          <p>No orders in either period.</p>
        </div>
      )}
    </WorkspaceCard>
  );
}
