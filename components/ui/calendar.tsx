"use client";

import { useEffect, useRef, type ComponentProps } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
} from "lucide-react";
import {
  DayPicker,
  type CustomComponents,
  type DayButton,
} from "react-day-picker";
import { Button } from "@/components/ui/button";
import { formatLocalDate } from "@/lib/calendar-date";
import { cn } from "@/lib/utils";
import "react-day-picker/style.css";
import "./calendar.css";

function CalendarDayButton({
  day,
  modifiers,
  ...props
}: ComponentProps<typeof DayButton>) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (modifiers.focused) ref.current?.focus();
  }, [modifiers.focused]);

  return (
    <Button
      ref={ref}
      variant="plain"
      data-day={formatLocalDate(day.date)}
      {...props}
    />
  );
}

const calendarComponents: Partial<CustomComponents> = {
  Root: ({ rootRef, ...props }) => (
    <div ref={rootRef} data-slot="calendar" {...props} />
  ),
  DayButton: CalendarDayButton,
  Chevron: ({ orientation = "left", size = 17, className }) => {
    const Icon = {
      left: ChevronLeft,
      right: ChevronRight,
      up: ChevronUp,
      down: ChevronDown,
    }[orientation];
    return <Icon aria-hidden="true" className={className} size={size} />;
  },
};

export function Calendar({
  className,
  components,
  showOutsideDays = true,
  navLayout = "around",
  weekStartsOn = 1,
  ...props
}: ComponentProps<typeof DayPicker>) {
  return (
    <DayPicker
      className={cn("ob-calendar", className)}
      components={{ ...calendarComponents, ...components }}
      showOutsideDays={showOutsideDays}
      navLayout={navLayout}
      weekStartsOn={weekStartsOn}
      {...props}
    />
  );
}
