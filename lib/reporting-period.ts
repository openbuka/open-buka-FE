export type ReportingPreset = "Today" | "Week" | "Month" | "Year";
export type WorkspacePeriod = {
  preset: ReportingPreset | "Custom";
  /** Inclusive calendar dates in the outlet's timezone. */
  start: string;
  end: string;
};

export function presetPeriod(
  preset: ReportingPreset,
  asOf: string,
): WorkspacePeriod {
  const start = new Date(`${asOf}T00:00:00Z`);
  if (preset === "Week")
    start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));
  if (preset === "Month") start.setUTCDate(1);
  if (preset === "Year") start.setUTCMonth(0, 1);
  return { preset, start: start.toISOString().slice(0, 10), end: asOf };
}
