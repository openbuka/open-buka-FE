"use client";

import Link from "next/link";
import { ChevronDown, Settings, Store } from "lucide-react";
import { type ReactNode, useRef } from "react";
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { WorkspaceSignOutButton } from "./sign-out-button";
import styles from "./account-menu.module.css";

export function WorkspaceAccountMenu({
  name,
  fallbackName = "Account",
  email,
  role,
  avatar,
  verifiedBadge,
  settingsHref,
  settingsLabel,
  isSettings,
  onSwitchWorkspace,
  signOutAction,
}: {
  name: string;
  fallbackName?: string;
  email: string;
  role: string;
  avatar: ReactNode;
  verifiedBadge?: ReactNode;
  settingsHref: string;
  settingsLabel?: string;
  isSettings?: boolean;
  onSwitchWorkspace?: () => void;
  signOutAction: () => Promise<void>;
}) {
  const leavingMenu = useRef(false);
  const settingsLink = useRef<HTMLAnchorElement>(null);
  const accountLabel = name ? `Account menu for ${name}` : "Account menu";

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={
            verifiedBadge ? accountLabel + ", verified account" : accountLabel
          }
          className={styles.account}
        >
          <span className={styles.accountAvatar}>
            {avatar}
            {verifiedBadge}
          </span>
          <span className={styles.accountName}>{name || "Account"}</span>
          <ChevronDown
            size={16}
            className={styles.chevron}
            aria-hidden="true"
          />
        </button>
      </PopoverTrigger>
      <PopoverContent
        className={styles.popover}
        align="end"
        aria-label="Account menu"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          settingsLink.current?.focus();
        }}
        onCloseAutoFocus={(event) => {
          if (leavingMenu.current) {
            event.preventDefault();
            leavingMenu.current = false;
          }
        }}
      >
        <p className={`${styles.popoverHeading} ${styles.accountIdentity}`}>
          <span>{name || fallbackName}</span>
          {verifiedBadge}
        </p>
        <p className={styles.popoverNote}>{email}</p>
        <span className={styles.role}>{role}</span>
        <div className={styles.accountLinks}>
          <PopoverClose asChild>
            <Link
              ref={settingsLink}
              href={settingsHref}
              aria-label={settingsLabel}
              aria-current={isSettings ? "page" : undefined}
              onNavigate={() => {
                leavingMenu.current = window.location.pathname !== settingsHref;
              }}
            >
              <Settings size={17} aria-hidden="true" /> Account settings
            </Link>
          </PopoverClose>
          {onSwitchWorkspace && (
            <PopoverClose asChild>
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => {
                  leavingMenu.current = true;
                  onSwitchWorkspace();
                }}
              >
                <Store size={17} aria-hidden="true" /> Switch workspace
              </button>
            </PopoverClose>
          )}
          <form action={signOutAction}>
            <WorkspaceSignOutButton />
          </form>
        </div>
      </PopoverContent>
    </Popover>
  );
}
