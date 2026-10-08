import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { cn } from "@/lib/utils";

// shadcn/ui Button, themed with OpenBuka's existing component styles.
const buttonVariants = cva("ui-button", {
  variants: {
    variant: {
      default: "button",
      secondary: "button button-secondary",
      outline: "button button-secondary",
      destructive: "button button-destructive",
      ghost: "ui-ghost",
      link: "text-link",
      plain: "",
    },
    size: {
      default: "",
      sm: "button-small",
      lg: "button-large",
      icon: "icon-button",
    },
  },
  defaultVariants: { variant: "default", size: "default" },
});
function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}
export { Button, buttonVariants };
