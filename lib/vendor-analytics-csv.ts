import type {
  AnalyticsChannel,
  AnalyticsRange,
  AnalyticsReport,
} from "./vendor-analytics";

type Figures = {
  orders?: number;
  quantity?: number;
  orderValue?: number;
  collected?: number;
  averageOrderValue?: number | null;
};

function csvCell(value: string | number | null | undefined) {
  if (value == null) return "";
  if (typeof value === "number") return String(Number(value.toFixed(2)));
  // A user-entered menu item should remain text when opened in a spreadsheet.
  const text = /^[\t\r\n]|^\s*[=+@-]/.test(value) ? "'" + value : value;
  return '"' + text.replaceAll('"', '""') + '"';
}

export function analyticsCsv(
  report: AnalyticsReport,
  channel: AnalyticsChannel,
) {
  const rows = [
    [
      "Section",
      "Category",
      "Start date",
      "End date",
      "Channel filter",
      "Orders",
      "Units",
      "Order value (NGN)",
      "Collected (NGN)",
      "Average order value (NGN)",
    ].join(","),
  ];
  function row(
    section: string,
    category: string,
    range: AnalyticsRange,
    figures: Figures,
  ) {
    rows.push(
      [
        section,
        category,
        range.start,
        range.end,
        channel,
        figures.orders,
        figures.quantity,
        figures.orderValue,
        figures.collected,
        figures.averageOrderValue,
      ]
        .map(csvCell)
        .join(","),
    );
  }
  row("Overview", "Selected period", report.range, report.current);
  row("Overview", "Previous period", report.previousRange, report.previous);
  for (const bucket of report.buckets) {
    row("Trend", "Selected period", bucket, bucket.current);
    row(
      "Trend",
      "Previous period",
      { start: bucket.previousStart, end: bucket.previousEnd },
      bucket.previous,
    );
  }
  for (const entry of report.channels)
    row("Order channels", entry.channel, report.range, entry);
  for (const entry of report.items)
    row("Menu items", entry.name, report.range, entry);
  for (const entry of report.payments)
    row("Payment status", entry.status, report.range, entry);
  for (const entry of report.paymentMethods)
    row("Payment methods", entry.method, report.range, {
      orders: entry.orders,
      collected: entry.orderValue,
    });
  for (const entry of report.statuses)
    row("Fulfilment", entry.status, report.range, entry);
  return rows.join("\r\n") + "\r\n";
}
