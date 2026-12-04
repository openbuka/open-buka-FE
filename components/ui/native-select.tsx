import * as React from "react";
import { cn } from "@/lib/utils";
import { ChevronDownIcon } from "lucide-react";

function NativeSelect({
  className,
  wrapperClassName,
  leadingIcon,
  tone,
  size = "default",
  ...props
}: Omit<React.ComponentProps<"select">, "size"> & {
  size?: "sm" | "default";
  wrapperClassName?: string;
  leadingIcon?: React.ReactNode;
  tone?: "inverse";
}) {
  return (
    <span
      className={cn("ob-control-wrap", wrapperClassName)}
      data-slot="native-select-wrapper"
      data-tone={tone}
    >
      {leadingIcon && (
        <span className="ob-control-leading" aria-hidden="true">
          {leadingIcon}
        </span>
      )}
      <select
        data-slot="native-select"
        data-size={size}
        className={cn("ob-control", className)}
        {...props}
      />
      {!props.multiple && (
        <ChevronDownIcon
          size={16}
          strokeWidth={1.75}
          aria-hidden="true"
          data-slot="native-select-icon"
        />
      )}
    </span>
  );
}

function NativeSelectOption({
  className,
  ...props
}: React.ComponentProps<"option">) {
  return (
    <option
      data-slot="native-select-option"
      className={cn("bg-[Canvas] text-[CanvasText]", className)}
      {...props}
    />
  );
}

function NativeSelectOptGroup({
  className,
  ...props
}: React.ComponentProps<"optgroup">) {
  return (
    <optgroup
      data-slot="native-select-optgroup"
      className={cn("bg-[Canvas] text-[CanvasText]", className)}
      {...props}
    />
  );
}

export { NativeSelect, NativeSelectOptGroup, NativeSelectOption };
