"use client";
import { useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetClose,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";

export function Dialog({
  open,
  onClose,
  title,
  children,
  drawer = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  drawer?: boolean;
}) {
  const previousFocus = useRef<HTMLElement | null>(null);
  return (
    <Sheet
      open={open}
      onOpenChange={(value) => {
        if (!value) onClose();
      }}
    >
      <SheetContent
        className={drawer ? "dialog drawer" : "dialog"}
        showCloseButton={false}
        aria-describedby={undefined}
        onOpenAutoFocus={() => {
          previousFocus.current =
            document.activeElement instanceof HTMLElement
              ? document.activeElement
              : null;
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          previousFocus.current?.focus();
        }}
      >
        <div className="dialog-inner">
          <div className="dialog-heading">
            <SheetTitle>{title}</SheetTitle>
            <SheetClose asChild>
              <Button
                variant="plain"
                className="icon-button"
                aria-label="Close dialog"
              >
                <X size={22} />
              </Button>
            </SheetClose>
          </div>
          {children}
        </div>
      </SheetContent>
    </Sheet>
  );
}
