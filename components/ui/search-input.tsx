"use client";

import { useImperativeHandle, useRef, type ComponentProps } from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type SearchInputProps = Omit<ComponentProps<typeof Input>, "type"> & {
  wrapperClassName?: string;
  onClear?: () => void;
};

export function SearchInput({
  wrapperClassName,
  ref,
  onClear,
  ...props
}: SearchInputProps) {
  const input = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => input.current!, []);

  return (
    <span
      data-slot="search-input-wrapper"
      className={cn("ob-control-wrap", wrapperClassName)}
    >
      <span aria-hidden="true" className="ob-control-leading">
        <Search size={16} strokeWidth={1.75} />
      </span>
      <Input {...props} ref={input} type="search" />
      {onClear && !props.readOnly && !props.disabled && (
        <button
          type="button"
          className="ob-control-clear"
          aria-label="Clear search"
          onClick={() => {
            input.current?.focus();
            onClear();
          }}
        >
          <X size={15} aria-hidden="true" />
        </button>
      )}
    </span>
  );
}
