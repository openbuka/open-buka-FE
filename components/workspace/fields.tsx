"use client";

import {
  cloneElement,
  useId,
  useState,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from "react";
import { Controller, useForm } from "react-hook-form";
import { Check, CircleAlert, Eye, EyeOff } from "lucide-react";
import { WorkspaceButton, WorkspaceCard } from "./records";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { PhoneInput } from "@/components/ui/phone-input";
import { SearchInput } from "@/components/ui/search-input";
import { Textarea } from "@/components/ui/textarea";
import { DateControl } from "./date-control";

type FieldText = {
  label: string;
  hint?: string;
  error?: string;
  success?: string;
};

type FieldControl = Pick<
  ComponentProps<"input">,
  "id" | "aria-invalid" | "aria-describedby" | "required"
>;

function FieldFrame({
  label,
  hint,
  error,
  success,
  children,
  action,
}: FieldText & {
  children: ReactElement<FieldControl>;
  action?: ReactNode;
}) {
  const generatedId = useId();
  const id = children.props.id ?? generatedId;
  const feedback = error || success;
  const describedBy =
    [
      children.props["aria-describedby"],
      hint && `${id}-hint`,
      feedback && `${id}-feedback`,
    ]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <Field
      className="ob-field"
      data-invalid={!!error}
      data-valid={!!success && !error}
    >
      <FieldLabel className="ob-field-label" id={`${id}-label`} htmlFor={id}>
        {label}
        {children.props.required && (
          <span aria-hidden="true" className="ob-field-required">
            *
          </span>
        )}
      </FieldLabel>
      <div className="ob-field-control" data-action={!!action}>
        {cloneElement(children, {
          id,
          "aria-invalid": error ? true : children.props["aria-invalid"],
          "aria-describedby": describedBy,
        })}
        {action}
      </div>
      {hint && (
        <p className="ob-field-hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {feedback && (
        <p className="ob-field-feedback" id={`${id}-feedback`}>
          {error ? (
            <CircleAlert size={14} aria-hidden="true" />
          ) : (
            <Check size={14} aria-hidden="true" />
          )}
          {feedback}
        </p>
      )}
    </Field>
  );
}

export function WorkspaceInput({
  label,
  hint,
  error,
  success,
  ...props
}: FieldText & ComponentProps<typeof Input>) {
  return (
    <FieldFrame label={label} hint={hint} error={error} success={success}>
      {props.type === "search" ? (
        <SearchInput {...props} />
      ) : (
        <Input {...props} />
      )}
    </FieldFrame>
  );
}

export function WorkspacePhone({
  label,
  hint,
  error,
  success,
  ...props
}: FieldText & ComponentProps<typeof PhoneInput>) {
  return (
    <FieldFrame label={label} hint={hint} error={error} success={success}>
      <PhoneInput {...props} />
    </FieldFrame>
  );
}

export function WorkspacePassword({
  label,
  hint,
  error,
  success,
  ...props
}: FieldText & Omit<ComponentProps<typeof Input>, "type">) {
  const [shown, setShown] = useState(false);
  return (
    <FieldFrame
      label={label}
      hint={hint}
      error={error}
      success={success}
      action={
        <button
          className="ob-field-reveal"
          type="button"
          disabled={props.disabled}
          onClick={() => setShown(!shown)}
          aria-label={shown ? "Hide password" : "Show password"}
        >
          {shown ? (
            <EyeOff size={17} aria-hidden="true" />
          ) : (
            <Eye size={17} aria-hidden="true" />
          )}
        </button>
      }
    >
      <Input {...props} type={shown ? "text" : "password"} />
    </FieldFrame>
  );
}

export function WorkspaceDate({
  label,
  hint,
  error,
  success,
  ...props
}: FieldText & ComponentProps<typeof DateControl>) {
  return (
    <FieldFrame label={label} hint={hint} error={error} success={success}>
      <DateControl {...props} label={label} />
    </FieldFrame>
  );
}

export function WorkspaceSelect({
  label,
  hint,
  error,
  success,
  ...props
}: FieldText & ComponentProps<typeof NativeSelect>) {
  return (
    <FieldFrame label={label} hint={hint} error={error} success={success}>
      <NativeSelect {...props} />
    </FieldFrame>
  );
}

export function WorkspaceTextarea({
  label,
  hint,
  error,
  success,
  ...props
}: FieldText & ComponentProps<typeof Textarea>) {
  return (
    <FieldFrame label={label} hint={hint} error={error} success={success}>
      <Textarea {...props} />
    </FieldFrame>
  );
}

type AccessDetails = {
  name: string;
  email: string;
  password: string;
  role: string;
  startsOn: string;
  notes: string;
};

export function WorkspaceFieldsExample() {
  const {
    register,
    control,
    handleSubmit,
    reset,
    setFocus,
    formState: { errors },
  } = useForm<AccessDetails>({
    shouldFocusError: false,
    defaultValues: {
      name: "",
      email: "",
      password: "",
      role: "vendor",
      startsOn: "",
      notes: "",
    },
  });
  const [checked, setChecked] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const titleId = useId();
  return (
    <WorkspaceCard asChild>
      <form
        className="ob-field-example"
        aria-labelledby={titleId}
        noValidate
        onChange={() => setChecked(false)}
        onSubmit={handleSubmit(
          () => setChecked(true),
          (invalidFields) => {
            setChecked(false);
            // Focus once so a delayed second focus cannot interrupt the calendar.
            const [firstField] = Object.keys(
              invalidFields,
            ) as (keyof AccessDetails)[];
            if (firstField) setFocus(firstField);
          },
        )}
      >
        <h2 className="ob-field-example-title" id={titleId}>
          Team member access
        </h2>
        <div className="ob-field-example-grid">
          <WorkspaceInput
            label="Display name"
            required
            autoComplete="off"
            maxLength={80}
            placeholder="e.g. Amaka Obi"
            {...register("name", {
              validate: (value) =>
                value.trim().length >= 2 || "Enter at least two characters.",
            })}
            error={errors.name?.message}
          />
          <WorkspaceInput
            label="Email address"
            type="email"
            required
            autoComplete="off"
            maxLength={254}
            placeholder="amaka@example.com"
            {...register("email", {
              required: "Enter an email address.",
              pattern: {
                value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                message: "Enter a complete email address.",
              },
            })}
            error={errors.email?.message}
            success={checked ? "Valid email format." : undefined}
          />
          <WorkspaceSelect label="Workspace role" {...register("role")}>
            <option value="admin">Admin</option>
            <option value="vendor">Vendor</option>
            <option value="foodie">Food patron</option>
            <option value="supplier">Supplier</option>
          </WorkspaceSelect>
          <WorkspaceInput
            label="Organisation"
            disabled
            value="Example kitchen"
            readOnly
          />
          <WorkspacePassword
            key={resetKey}
            label="Example password"
            required
            autoComplete="new-password"
            placeholder="At least 8 characters"
            {...register("password", {
              minLength: {
                value: 8,
                message: "Use at least eight characters.",
              },
              required: "Enter an example password.",
            })}
            error={errors.password?.message}
          />
          <Controller
            name="startsOn"
            control={control}
            rules={{ required: "Choose a start date." }}
            render={({ field, fieldState }) => (
              <WorkspaceDate
                label="Access start date"
                required
                ref={field.ref}
                name={field.name}
                value={field.value}
                onBlur={field.onBlur}
                onValueChange={(date) => {
                  field.onChange(date);
                  setChecked(false);
                }}
                error={fieldState.error?.message}
              />
            )}
          />
          <div className="ob-field-example-notes">
            <WorkspaceTextarea
              label="Access notes"
              hint="Optional. Up to 300 characters."
              rows={3}
              maxLength={300}
              placeholder="Add instructions for this team member"
              {...register("notes")}
            />
          </div>
        </div>
        <div className="ob-field-example-actions">
          <WorkspaceButton type="submit" variant="primary">
            Check details
          </WorkspaceButton>
          <WorkspaceButton
            type="button"
            variant="secondary"
            onClick={() => {
              reset();
              setChecked(false);
              setResetKey((key) => key + 1);
            }}
          >
            Reset
          </WorkspaceButton>
          <p role="status" className="ob-field-example-status">
            {checked && "Example details checked."}
          </p>
        </div>
      </form>
    </WorkspaceCard>
  );
}
