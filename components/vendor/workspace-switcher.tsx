"use client";

import Link from "next/link";
import {
  useId,
  useRef,
  useState,
  useTransition,
  type KeyboardEvent,
  type ReactElement,
} from "react";
import { Check, Pin, Plus, Store } from "lucide-react";
import {
  setWorkspaceDefault,
  switchVendorWorkspace,
} from "@/app/vendor/actions";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { VENDOR_ROLES } from "@/lib/vendor-auth-types";
import type { DashboardVendor } from "./dashboard-data";
import styles from "./workspace-switcher.module.css";

function navigateOptions(event: KeyboardEvent<HTMLUListElement>) {
  const keys = ["ArrowDown", "ArrowUp", "Home", "End"];
  if (!keys.includes(event.key)) return;
  const options = Array.from(event.currentTarget.querySelectorAll("button"));
  const index = options.indexOf(document.activeElement as HTMLButtonElement);
  if (index === -1) return;
  event.preventDefault();
  if (event.key === "Home") options[0].focus();
  else if (event.key === "End") options[options.length - 1].focus();
  else {
    const step = event.key === "ArrowDown" ? 1 : -1;
    options[(index + step + options.length) % options.length].focus();
  }
}

export function VendorWorkspaceSwitcher({
  vendor,
  children,
  open,
  onOpenChange,
  align = "start",
}: {
  vendor: Pick<
    DashboardVendor,
    "selectedWorkspaceId" | "preferredWorkspaceId" | "workspaces"
  >;
  children: ReactElement;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  align?: "start" | "center" | "end";
}) {
  const [localOpen, setLocalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const pinned = vendor.preferredWorkspaceId === vendor.selectedWorkspaceId;
  const defaultLabelId = useId();
  const activeOption = useRef<HTMLButtonElement>(null);
  const requestedWorkspace = useRef<string | null>(null);
  function changeOpen(next: boolean) {
    if (open === undefined) setLocalOpen(next);
    onOpenChange?.(next);
    setError(null);
  }
  function choose(id: string) {
    if (pending) return;
    if (id === vendor.selectedWorkspaceId) {
      changeOpen(false);
      return;
    }
    requestedWorkspace.current = id;
    setError(null);
    startTransition(async () => {
      const result = await switchVendorWorkspace(id);
      if (result.error) {
        requestedWorkspace.current = null;
        setError(result.error);
      }
    });
  }
  function changeDefault() {
    if (pending) return;
    setError(null);
    startTransition(async () => {
      const result = await setWorkspaceDefault(
        vendor.selectedWorkspaceId,
        !pinned,
      );
      setError(result.error);
    });
  }
  return (
    <Popover open={open ?? localOpen} onOpenChange={changeOpen}>
      <PopoverTrigger
        asChild
        data-workspace-trigger={vendor.selectedWorkspaceId}
      >
        {children}
      </PopoverTrigger>
      <PopoverContent
        align={align}
        aria-label="Switch workspace"
        className={styles.menu}
        onOpenAutoFocus={(event) => {
          if (activeOption.current) {
            event.preventDefault();
            activeOption.current.focus();
          }
        }}
        onCloseAutoFocus={(event) => {
          // Changing outlet remounts the dashboard, including its trigger.
          const trigger = document.querySelector<HTMLButtonElement>(
            "[data-workspace-trigger]",
          );
          if (
            trigger &&
            trigger.dataset.workspaceTrigger === requestedWorkspace.current
          ) {
            event.preventDefault();
            trigger.focus({ preventScroll: true });
          }
        }}
      >
        <p className={styles.heading}>Switch workspace</p>
        <ul
          className={styles.options}
          aria-busy={pending}
          onKeyDown={navigateOptions}
        >
          {vendor.workspaces.map((workspace) => {
            const current = workspace.id === vendor.selectedWorkspaceId;
            const role = VENDOR_ROLES[workspace.role];
            return (
              <li key={workspace.id}>
                <button
                  type="button"
                  className={styles.option}
                  ref={current ? activeOption : undefined}
                  aria-current={current || undefined}
                  aria-label={`${workspace.businessName}, ${workspace.outletName}, ${role}`}
                  aria-describedby={
                    vendor.preferredWorkspaceId === workspace.id
                      ? defaultLabelId
                      : undefined
                  }
                  aria-disabled={pending || undefined}
                  onClick={() => choose(workspace.id)}
                >
                  <span className={styles.store}>
                    <Store size={17} aria-hidden="true" />
                  </span>
                  <span className={styles.details}>
                    <strong>{workspace.outletName}</strong>
                    <span>
                      {workspace.businessName} · {role}
                    </span>
                    {vendor.preferredWorkspaceId === workspace.id && (
                      <span id={defaultLabelId} className={styles.defaultLabel}>
                        Sign-in default
                      </span>
                    )}
                  </span>
                  {current && (
                    <Check
                      size={17}
                      className={styles.check}
                      aria-hidden="true"
                    />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
        {pending && (
          <p role="status" className={styles.message}>
            Updating workspace…
          </p>
        )}
        {error && (
          <p role="alert" className={styles.message}>
            {error}
          </p>
        )}
        <div className={styles.footer}>
          {vendor.workspaces.length > 1 && (
            <button type="button" disabled={pending} onClick={changeDefault}>
              <Pin size={16} aria-hidden="true" />{" "}
              {pinned ? "Use last opened workspace" : "Set as sign-in default"}
            </button>
          )}
          <Link href="/vendor/sign-up">
            <Plus size={16} aria-hidden="true" /> Register a new business
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}
