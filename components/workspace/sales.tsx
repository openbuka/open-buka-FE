"use client";

import { useId, useState } from "react";
import { CalendarDays, ClipboardList, Coins, Wallet } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { naira } from "@/data/catalog";
import {
  presetPeriod,
  type ReportingPreset,
  type WorkspacePeriod,
} from "@/lib/reporting-period";
import {
  formatCalendarDate,
  formatCalendarDateRange,
  formatLocalDate,
  parseLocalDate,
} from "@/lib/calendar-date";
import {
  StatusPill,
  WorkspaceButton,
  WorkspaceCard,
  WorkspaceMetricCard,
  WorkspaceTable,
} from "./records";

export type { WorkspacePeriod } from "@/lib/reporting-period";
const standardPresets = ["Today", "Week", "Month"] as const;

function CustomDates({
  value,
  asOf,
  onApply,
}: {
  value: WorkspacePeriod;
  asOf: string;
  onApply: (period: WorkspacePeriod) => void;
}) {
  const [range, setRange] = useState<DateRange>(() => ({
    from: parseLocalDate(value.start),
    to: parseLocalDate(value.end),
  }));
  const lastDay = parseLocalDate(asOf);
  const start = range.from && formatLocalDate(range.from);
  const end = range.to && formatLocalDate(range.to);
  const complete = start && end && end <= asOf;

  return (
    <div className="ob-custom-dates">
      <p className="ob-range-summary" role="status">
        {start && end
          ? formatCalendarDateRange(start, end)
          : start
            ? `${formatCalendarDate(start)} · Choose an end date`
            : "Choose a start date"}
      </p>
      <Calendar
        aria-label="Reporting dates"
        mode="range"
        selected={range}
        defaultMonth={range.from ?? lastDay}
        endMonth={lastDay}
        disabled={lastDay && { after: lastDay }}
        onSelect={setRange}
        resetOnSelect
        required
        autoFocus
      />
      <div className="ob-custom-dates-actions">
        <PopoverClose asChild>
          <WorkspaceButton variant="quiet">Cancel</WorkspaceButton>
        </PopoverClose>
        <WorkspaceButton
          variant="primary"
          disabled={!complete}
          onClick={() => {
            if (complete) onApply({ preset: "Custom", start, end });
          }}
        >
          Apply range
        </WorkspaceButton>
      </div>
    </div>
  );
}

/** Controlled period selector. asOf is the latest available report date (YYYY-MM-DD). */
export function WorkspacePeriodFilter({
  value,
  asOf,
  onChange,
  presets = standardPresets,
}: {
  value: WorkspacePeriod;
  asOf: string;
  onChange: (period: WorkspacePeriod) => void;
  presets?: readonly ReportingPreset[];
}) {
  const [open, setOpen] = useState(false);
  const labelId = useId();
  return (
    <div
      className="ob-period-filter"
      role="group"
      aria-label="Reporting period"
    >
      {presets.map((preset) => (
        <Button
          variant="plain"
          type="button"
          key={preset}
          aria-pressed={value.preset === preset}
          onClick={() => onChange(presetPeriod(preset, asOf))}
        >
          {preset}
        </Button>
      ))}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="plain"
            aria-pressed={value.preset === "Custom"}
          >
            <CalendarDays size={15} aria-hidden="true" />
            Custom
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="ob-period-popover ob-workspace"
          align="end"
          sideOffset={8}
          collisionPadding={12}
          aria-labelledby={labelId}
        >
          <h3 id={labelId}>Custom reporting period</h3>
          <CustomDates
            value={value}
            asOf={asOf}
            onApply={(period) => {
              onChange(period);
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}

const reportDate = "2026-12-03";
const sales = [
  {
    id: "OB-1052",
    date: "2026-12-03",
    customer: "Ada Eze",
    method: "Transfer",
    status: "Settled",
    amount: 6200,
  },
  {
    id: "OB-1051",
    date: "2026-12-03",
    customer: "Chuka Obi",
    method: "Card",
    status: "Pending",
    amount: 4800,
  },
  {
    id: "OB-1049",
    date: "2026-12-02",
    customer: "Bisi Ade",
    method: "Cash",
    status: "Settled",
    amount: 3500,
  },
  {
    id: "OB-1046",
    date: "2026-12-01",
    customer: "Tunde Bello",
    method: "Card",
    status: "Settled",
    amount: 7200,
  },
  {
    id: "OB-1041",
    date: "2026-11-30",
    customer: "Amaka Obi",
    method: "Transfer",
    status: "Refunded",
    amount: 4500,
  },
  {
    id: "OB-1032",
    date: "2026-11-23",
    customer: "Nneka Eze",
    method: "Transfer",
    status: "Settled",
    amount: 5600,
  },
] as const;

export function WorkspaceSalesExample() {
  const [period, setPeriod] = useState<WorkspacePeriod>(() =>
    presetPeriod("Month", reportDate),
  );
  const periodLabel = formatCalendarDateRange(period.start, period.end);
  const rows = sales.filter(
    ({ date }) => date >= period.start && date <= period.end,
  );
  const sum = (status: "Settled" | "Pending") =>
    rows.reduce(
      (total, row) => total + (row.status === status ? row.amount : 0),
      0,
    );

  return (
    <div className="ob-records-example">
      <div className="ob-sales-filter-bar">
        <div>
          <h2>Sales report</h2>
          <p>Sample ledger through {formatCalendarDate(reportDate)}</p>
        </div>
        <WorkspacePeriodFilter
          value={period}
          asOf={reportDate}
          onChange={setPeriod}
        />
      </div>
      <div className="ob-record-metrics">
        <WorkspaceMetricCard
          label="Settled payments"
          value={naira(sum("Settled"))}
          icon={<Wallet size={18} />}
        />
        <WorkspaceMetricCard
          label="Pending payments"
          value={naira(sum("Pending"))}
          icon={<Coins size={18} />}
        />
        <WorkspaceMetricCard
          label="Transactions"
          value={rows.length}
          icon={<ClipboardList size={18} />}
        />
      </div>
      <WorkspaceCard>
        <div className="ob-table-toolbar">
          <h2>Customer payments</h2>
          <span className="ob-sales-range">{periodLabel}</span>
        </div>
        <WorkspaceTable caption="Customer payments">
          <TableHeader>
            <TableRow>
              {["Order", "Date", "Payment method", "Status", "Amount"].map(
                (label) => (
                  <TableHead key={label} scope="col">
                    {label}
                  </TableHead>
                ),
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableHead scope="row">
                  <strong>{row.id}</strong>
                  <small>{row.customer}</small>
                </TableHead>
                <TableCell className="ob-sale-date">
                  <time dateTime={row.date}>
                    {formatCalendarDate(row.date)}
                  </time>
                </TableCell>
                <TableCell>{row.method}</TableCell>
                <TableCell>
                  <StatusPill
                    tone={
                      row.status === "Settled"
                        ? "success"
                        : row.status === "Pending"
                          ? "attention"
                          : "neutral"
                    }
                  >
                    {row.status}
                  </StatusPill>
                </TableCell>
                <TableCell className="ob-record-value">
                  {naira(row.amount)}
                </TableCell>
              </TableRow>
            ))}
            {!rows.length && (
              <TableRow>
                <TableCell className="ob-table-empty" colSpan={5}>
                  No payments in this period.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </WorkspaceTable>
        <div className="ob-table-footer" role="status">
          {rows.length} {rows.length === 1 ? "transaction" : "transactions"} ·{" "}
          {periodLabel}
        </div>
      </WorkspaceCard>
    </div>
  );
}
