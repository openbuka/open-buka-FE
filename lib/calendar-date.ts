/** Calendar dates are civil dates in the user's timezone, including at DST boundaries. */
export function formatLocalDate(date: Date): string {
  return [
    String(date.getFullYear()).padStart(4, "0"),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

export function parseLocalDate(value: string): Date | undefined {
  if (!/^\d{4,}-\d{2}-\d{2}$/.test(value)) return undefined;
  const [year, month, day] = value.split("-").map(Number);
  if (year < 1) return undefined;
  const date = new Date(2000, 0, 1, 12);
  date.setFullYear(year, month - 1, day);
  return formatLocalDate(date) === value ? date : undefined;
}

// Keep server and browser labels identical across different versions of ICU.
const shortMonths = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sept",
  "Oct",
  "Nov",
  "Dec",
];

export function formatCalendarDate(iso: string): string {
  const [year, month, day] = iso.split("-");
  return `${Number(day)} ${shortMonths[Number(month) - 1]} ${year}`;
}

export function formatCalendarDateRange(start: string, end: string): string {
  const endLabel = formatCalendarDate(end);
  if (start === end) return endLabel;

  const [startYear, startMonth, startDay] = start.split("-");
  const [endYear, endMonth] = end.split("-");
  if (startYear !== endYear)
    return `${formatCalendarDate(start)} – ${endLabel}`;
  if (startMonth === endMonth) return `${Number(startDay)}–${endLabel}`;
  return `${Number(startDay)} ${shortMonths[Number(startMonth) - 1]} – ${endLabel}`;
}
