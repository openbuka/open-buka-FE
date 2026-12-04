"use client";

import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { NativeSelect } from "@/components/ui/native-select";
import { WorkspaceButton } from "@/components/workspace/records";
import { WorkspacePeriodFilter } from "@/components/workspace/sales";
import { formatCalendarDateRange } from "@/lib/calendar-date";
import { presetPeriod } from "@/lib/reporting-period";
import {
  ANALYTICS_CHANNELS,
  buildAnalyticsReport,
  type AnalyticsChannel,
  type AnalyticsDay,
} from "@/lib/vendor-analytics";
import { analyticsCsv } from "@/lib/vendor-analytics-csv";
import { AnalyticsChannels, AnalyticsDetails } from "./analytics-details";
import { AnalyticsTrend } from "./analytics-trend";
import { VendorMetricCards } from "./performance";
import styles from "./analytics.module.css";

const presets = ["Today", "Week", "Month", "Year"] as const;

export function VendorAnalytics({
  days,
  today,
  workspaceId,
}: {
  days: AnalyticsDay[];
  today: string;
  workspaceId: string;
}) {
  const [period, setPeriod] = useState(() => presetPeriod("Week", today));
  const [channel, setChannel] = useState<AnalyticsChannel>("All");
  const report = useMemo(
    () => buildAnalyticsReport(days, period, channel),
    [days, period, channel],
  );

  function exportReport() {
    const file = new Blob(["\uFEFF", analyticsCsv(report, channel)], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = `openbuka-analytics-${workspaceId}-${period.start}-${period.end}.csv`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <section className={styles.report} aria-labelledby="vendor-report-heading">
      <div className={styles.reportHeader}>
        <div>
          <h2 id="vendor-report-heading">Performance report</h2>
          <p className={styles.dates} aria-live="polite">
            <strong>{formatCalendarDateRange(period.start, period.end)}</strong>{" "}
            <span>
              vs{" "}
              {formatCalendarDateRange(
                report.previousRange.start,
                report.previousRange.end,
              )}
            </span>
          </p>
        </div>
        <WorkspaceButton onClick={exportReport} className={styles.export}>
          <Download size={15} aria-hidden="true" /> Export CSV
        </WorkspaceButton>
      </div>
      <div className={styles.filters}>
        <WorkspacePeriodFilter
          value={period}
          asOf={today}
          presets={presets}
          onChange={setPeriod}
        />
        <NativeSelect
          aria-label="Filter by order channel"
          wrapperClassName={styles.channel}
          value={channel}
          onChange={(event) =>
            setChannel(event.target.value as AnalyticsChannel)
          }
        >
          <option value="All">All channels</option>
          {ANALYTICS_CHANNELS.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </NativeSelect>
      </div>
      <VendorMetricCards
        report={report}
        comparisonLabel={
          period.preset === "Today" ? "yesterday" : "previous period"
        }
      />
      <div className={styles.topGrid}>
        <AnalyticsTrend report={report} />
        <AnalyticsChannels report={report} />
      </div>
      <AnalyticsDetails report={report} />
      <p className={styles.note}>
        Figures use the date each order was placed in Lagos time. Collected is
        the value of orders marked paid.
      </p>
    </section>
  );
}
