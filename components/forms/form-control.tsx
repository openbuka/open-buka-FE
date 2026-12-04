"use client";

import { useId, type ComponentProps } from "react";
import { Controller, useController, useFormContext } from "react-hook-form";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Checkbox } from "@/components/ui/checkbox";

type Props = {
  name: string;
  label: string;
  kind?: "input" | "textarea" | "select";
  type?: ComponentProps<"input">["type"];
  placeholder?: string;
  autoComplete?: string;
  options?: readonly (string | { value: string; label: string })[];
  maxLength?: number;
};

export function FormControl({
  name,
  label,
  kind = "input",
  options = [],
  ...props
}: Props) {
  const id = useId();
  const { control, formState } = useFormContext();
  const {
    field,
    fieldState: { error },
  } = useController({ name, control });
  const controlProps = {
    ...field,
    value: field.value ?? "",
    disabled: !formState.isReady,
    id,
    "aria-invalid": !!error,
    "aria-describedby": error ? `${id}-error` : undefined,
  };
  return (
    <Field data-invalid={!!error}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {kind === "select" ? (
        <NativeSelect {...controlProps}>
          {props.placeholder && (
            <NativeSelectOption value="" disabled>
              {props.placeholder}
            </NativeSelectOption>
          )}
          {options.map((option) => {
            const { label, value } =
              typeof option === "string"
                ? { label: option, value: option }
                : option;
            return (
              <NativeSelectOption key={value} value={value}>
                {label}
              </NativeSelectOption>
            );
          })}
        </NativeSelect>
      ) : kind === "textarea" ? (
        <Textarea
          {...controlProps}
          placeholder={props.placeholder}
          autoComplete={props.autoComplete}
          maxLength={props.maxLength}
        />
      ) : (
        <Input {...controlProps} {...props} />
      )}
      {error && <FieldError id={`${id}-error`} errors={[error]} />}
    </Field>
  );
}

export function FormCheckbox({ name, label }: { name: string; label: string }) {
  const id = useId();
  const { control, formState } = useFormContext();
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <div className="form-check-row">
            <Checkbox
              id={id}
              name={field.name}
              ref={field.ref}
              checked={field.value}
              disabled={!formState.isReady}
              onCheckedChange={(checked) => field.onChange(checked === true)}
              onBlur={field.onBlur}
              aria-invalid={fieldState.invalid}
              aria-describedby={fieldState.error ? `${id}-error` : undefined}
            />
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
          </div>
          {fieldState.error && (
            <FieldError id={`${id}-error`} errors={[fieldState.error]} />
          )}
        </Field>
      )}
    />
  );
}
