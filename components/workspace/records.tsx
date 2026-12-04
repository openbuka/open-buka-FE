"use client";

import type { ComponentProps, ReactNode } from "react";
import { Check, CircleAlert, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableCaption } from "@/components/ui/table";
import { cn } from "@/lib/utils";

export type WorkspaceRole = "admin" | "vendor" | "foodie" | "supplier";
export type StatusTone =
  "neutral" | "info" | "attention" | "success" | "critical" | "purple";
export type LifecycleTone =
  "orange" | "green" | "amber" | "blue" | "neutral" | "idle";

export function WorkspaceButton({
  variant = "secondary",
  className,
  type = "button",
  ...props
}: Omit<ComponentProps<typeof Button>, "variant" | "size"> & {
  variant?: "primary" | "secondary" | "quiet" | "danger";
}) {
  return (
    <Button
      {...props}
      type={type}
      variant="plain"
      className={cn("ob-action", `ob-action--${variant}`, className)}
    />
  );
}

export function WorkspaceCard({
  className,
  ...props
}: ComponentProps<typeof Card>) {
  return <Card {...props} className={cn("ob-record-card", className)} />;
}

export function WorkspaceMetricCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <WorkspaceCard className="ob-metric-card">
      <dl>
        <dt>{label}</dt>
        <dd>{value}</dd>
      </dl>
      {icon && (
        <span className="ob-metric-icon" aria-hidden="true">
          {icon}
        </span>
      )}
    </WorkspaceCard>
  );
}

export function StatusPill({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: StatusTone;
}) {
  return (
    <span className="ob-status-pill" data-tone={tone}>
      <span className="ob-status-dot" aria-hidden="true" />
      {children}
    </span>
  );
}

/** `current` is the zero-based index of the current stage. */
export function LifecycleCell({
  stages,
  current,
  tone = "neutral",
}: {
  stages: readonly string[];
  current: number;
  tone?: LifecycleTone;
}) {
  if (!stages.length) return null;
  const index = Math.min(Math.max(Math.trunc(current), 0), stages.length - 1);
  return (
    <div className="ob-lifecycle" data-tone={tone}>
      <span>
        {stages[index]}
        <span className="sr-only">
          , step {index + 1} of {stages.length}
        </span>
      </span>
      <span className="ob-lifecycle-track" aria-hidden="true">
        {stages.map((stage, i) => (
          <i key={stage} data-filled={i <= index} />
        ))}
      </span>
    </div>
  );
}

export function WorkspaceCallout({
  title,
  children,
  action,
  tone = "info",
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  tone?: StatusTone;
}) {
  const Icon =
    tone === "success"
      ? Check
      : tone === "attention" || tone === "critical"
        ? CircleAlert
        : Info;
  return (
    <aside className="ob-callout" data-tone={tone} aria-label={title}>
      <Icon size={18} aria-hidden="true" />
      <div>
        <strong>{title}</strong>
        {children && <div className="ob-callout-body">{children}</div>}
      </div>
      {action && <div className="ob-callout-action">{action}</div>}
    </aside>
  );
}

export function WorkspaceTable({
  caption,
  children,
}: {
  caption: string;
  children: ReactNode;
}) {
  return (
    <Table
      className="ob-data-table"
      containerProps={{
        className: "ob-table-scroll",
        tabIndex: 0,
        role: "region",
        "aria-label": `${caption}, scrollable table`,
      }}
    >
      <TableCaption className="sr-only">{caption}</TableCaption>
      {children}
    </Table>
  );
}
