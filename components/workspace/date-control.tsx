"use client";

import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ComponentProps,
} from "react";
import { CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  formatCalendarDate,
  formatLocalDate,
  parseLocalDate,
} from "@/lib/calendar-date";
import { cn } from "@/lib/utils";

type DateControlProps = Pick<
  ComponentProps<"button">,
  | "id"
  | "ref"
  | "name"
  | "form"
  | "disabled"
  | "onBlur"
  | "className"
  | "aria-describedby"
  | "aria-invalid"
> & {
  label: string;
  formatValue?: (iso: string) => string;
  today?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (isoDate: string) => void;
  min?: string;
  max?: string;
  required?: boolean;
  readOnly?: boolean;
};

export function DateControl({
  id,
  ref,
  name,
  form,
  label,
  formatValue = formatCalendarDate,
  today,
  value,
  defaultValue = "",
  onValueChange,
  required,
  disabled,
  readOnly,
  min,
  max,
  className,
  onBlur,
  "aria-describedby": describedBy,
  "aria-invalid": invalid,
}: DateControlProps) {
  const trigger = useRef<HTMLButtonElement>(null);
  useImperativeHandle(ref, () => trigger.current!, []);
  const [open, setOpen] = useState(false);
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const [validationMessage, setValidationMessage] = useState("");
  const iso = value ?? uncontrolledValue;
  const selected = parseLocalDate(iso);
  const firstDay = parseLocalDate(min ?? "");
  const lastDay = parseLocalDate(max ?? "");
  const disabledDays = [
    ...(firstDay ? [{ before: firstDay }] : []),
    ...(lastDay ? [{ after: lastDay }] : []),
  ];

  useEffect(() => {
    const owner = trigger.current?.form;
    function reset() {
      setUncontrolledValue(defaultValue);
      setValidationMessage("");
      setOpen(false);
    }
    owner?.addEventListener("reset", reset);
    return () => owner?.removeEventListener("reset", reset);
  }, [defaultValue, form]);

  function selectDate(date?: Date) {
    const next = date ? formatLocalDate(date) : "";
    if (value === undefined) setUncontrolledValue(next);
    setValidationMessage("");
    onValueChange?.(next);
    setOpen(false);
  }

  return (
    <>
      <input
        hidden
        type="date"
        name={name}
        form={form}
        value={iso}
        disabled={disabled}
        readOnly={readOnly}
        required={required}
        min={min}
        max={max}
        onChange={(event) =>
          selectDate(parseLocalDate(event.currentTarget.value))
        }
        onInvalid={(event) => {
          event.preventDefault();
          setValidationMessage(event.currentTarget.validationMessage);
          trigger.current?.focus();
        }}
      />
      <Popover
        open={open}
        onOpenChange={(next) => {
          if (!readOnly) setOpen(next);
        }}
      >
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="plain"
            id={id}
            ref={trigger}
            form={form}
            disabled={disabled}
            aria-disabled={readOnly || undefined}
            onBlur={onBlur}
            className={cn("ob-control ob-date-trigger", className)}
            data-empty={!selected}
            aria-invalid={invalid || !!validationMessage || undefined}
            aria-describedby={
              [describedBy, validationMessage && `${id}-validity`]
                .filter(Boolean)
                .join(" ") || undefined
            }
            aria-labelledby={`${id}-label ${id}-value`}
          >
            <span id={`${id}-value`}>
              {selected ? formatValue(iso) : "Choose date"}
              {required && <span className="sr-only"> (required)</span>}
            </span>
            <CalendarDays aria-hidden="true" size={17} />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          aria-label={label}
          align="start"
          className="ob-date-popover"
          onOpenAutoFocus={(event) => event.preventDefault()}
        >
          <Calendar
            autoFocus
            mode="single"
            today={today ? parseLocalDate(today) : undefined}
            required
            selected={selected}
            defaultMonth={selected}
            startMonth={firstDay}
            endMonth={lastDay}
            disabled={disabledDays}
            onSelect={selectDate}
          />
          {!required && selected && (
            <Button
              type="button"
              variant="link"
              className="ob-date-clear"
              onClick={() => selectDate()}
            >
              Clear date
            </Button>
          )}
        </PopoverContent>
      </Popover>
      {validationMessage && (
        <p className="ob-date-validity" id={`${id}-validity`} role="alert">
          {validationMessage}
        </p>
      )}
    </>
  );
}
