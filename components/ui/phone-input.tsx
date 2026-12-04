"use client";

import type { ComponentProps } from "react";
import {
  PHONE_COUNTRIES,
  phoneDraftFromValue,
  phoneSubmissionValue,
  type PhoneDraft,
} from "@/lib/phone-number";
import { cn } from "@/lib/utils";
import { Input } from "./input";
import { NativeSelect, NativeSelectOption } from "./native-select";
import styles from "./phone-input.module.css";

type PhoneInputProps = Omit<
  ComponentProps<typeof Input>,
  "type" | "value" | "defaultValue" | "onChange"
> & {
  value: PhoneDraft;
  onValueChange: (value: PhoneDraft) => void;
};

const options = PHONE_COUNTRIES.map(({ country, name, callingCode }) => (
  <NativeSelectOption key={country} value={country}>
    {name} (+{callingCode})
  </NativeSelectOption>
));

function countryFlag(country: string) {
  return String.fromCodePoint(
    ...Array.from(country, (letter) => 0x1f1e6 + letter.charCodeAt(0) - 65),
  );
}

export function PhoneInput({
  name,
  value,
  onValueChange,
  className,
  disabled,
  readOnly,
  form,
  autoComplete = "tel-national",
  placeholder,
  ...props
}: PhoneInputProps) {
  const selected = PHONE_COUNTRIES.find(
    ({ country }) => country === value.country,
  )!;
  return (
    <span
      className={styles.control}
      data-slot="phone-input"
      data-invalid={props["aria-invalid"]}
    >
      <NativeSelect
        wrapperClassName={styles.picker}
        className={styles.country}
        aria-label="Country calling code"
        title={selected.name}
        autoComplete="off"
        disabled={disabled || readOnly}
        value={value.country}
        onChange={(event) =>
          onValueChange({
            country: event.target.value as PhoneDraft["country"],
            number: value.number,
          })
        }
        leadingIcon={
          <span className={styles.dial}>
            <span className={styles.flag}>{countryFlag(selected.country)}</span>
            +{selected.callingCode}
          </span>
        }
      >
        {options}
      </NativeSelect>
      <Input
        {...props}
        className={cn(styles.number, className)}
        form={form}
        disabled={disabled}
        readOnly={readOnly}
        type="tel"
        inputMode="tel"
        dir="ltr"
        autoComplete={autoComplete}
        placeholder={
          placeholder ??
          (value.country === "NG" ? "801 234 5678" : "National number")
        }
        value={value.number}
        onChange={(event) => {
          const entered = event.target.value;
          const draft = /^\s*(\+|00)/.test(entered)
            ? phoneDraftFromValue(entered, value.country)
            : { ...value, number: entered };
          onValueChange(draft);
        }}
      />
      {name && (
        <input
          type="hidden"
          name={name}
          form={form}
          disabled={disabled}
          value={phoneSubmissionValue(value)}
        />
      )}
    </span>
  );
}
