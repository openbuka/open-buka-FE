import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronRight, Settings, Store } from "lucide-react";
import { signOutVendor } from "@/app/vendor/actions";
import { VendorSignOutButton } from "./sign-out-button";
import { NativeSelect } from "@/components/ui/native-select";
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { formatCalendarDate } from "@/lib/calendar-date";
import { VENDOR_ROLES } from "@/lib/vendor-auth-types";
import type { VendorOrderStatus } from "@/lib/vendor-orders";
import type { navItems, VendorView } from "@/lib/vendor-navigation";
import type { DashboardVendor } from "./dashboard-data";
import { VendorWorkspaceSwitcher } from "./workspace-switcher";
import { VendorProfileAvatar } from "./profile-avatar";
import { VerifiedAccountBadge } from "./verified-account-badge";
import { playOrderSound, unlockOrderSound } from "./order-sound";
import styles from "./workspace-chrome.module.css";

export type VendorChromeData = Pick<
  DashboardVendor,
  | "role"
  | "businessName"
  | "outletName"
  | "settings"
  | "orders"
  | "workspaces"
  | "selectedWorkspaceId"
>;

const artwork = "/images/vendor-shell";

export function VendorRail({
  view,
  available,
}: {
  view: VendorView;
  available: ReadonlyArray<(typeof navItems)[number]>;
}) {
  const router = useRouter();
  return (
    <aside className={styles.rail} aria-label="Vendor workspace">
      <div className={styles.identity}>
        <Link
          href={`/vendor/${available[0].key}`}
          aria-label="OpenBuka vendor workspace"
        >
          <Image
            src="/logo-inverse.svg"
            width={129}
            height={33}
            alt=""
            className={styles.logo}
          />
        </Link>
      </div>
      <nav aria-label="Vendor navigation" className={styles.nav}>
        {available
          .filter(({ key }) => key !== "settings")
          .map(({ key, label }) => (
            <Link
              key={key}
              href={`/vendor/${key}`}
              aria-current={view === key ? "page" : undefined}
            >
              <Image
                src={`${artwork}/${key}.svg`}
                width={28}
                height={28}
                alt=""
              />
              {label}
            </Link>
          ))}
      </nav>
      <NativeSelect
        wrapperClassName={styles.mobileSelect}
        size="sm"
        tone="inverse"
        aria-label="Vendor navigation"
        value={view}
        onChange={(event) => {
          router.push(`/vendor/${event.currentTarget.value}`);
        }}
      >
        {available.map(({ key, label }) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </NativeSelect>
      <div className={styles.railFooter}>
        <Image
          className={styles.warmGlow}
          src={`${artwork}/warm-glow.svg`}
          width={300}
          height={300}
          alt=""
        />
        <Image
          className={styles.subtleArc}
          src={`${artwork}/subtle-arc.svg`}
          width={350}
          height={350}
          alt=""
        />
        <Image src={`${artwork}/cloche.svg`} width={36} height={36} alt="" />
        <p>
          Great food.
          <br />
          Happy customers.
        </p>
      </div>
    </aside>
  );
}

function OrderNotifications({
  vendor,
  openTicket,
}: {
  vendor: VendorChromeData;
  openTicket: (ref: string) => void;
}) {
  const preferences = vendor.settings.notifications;
  const { newOrders, preparingOrders, readyOrders, notificationSound } =
    preferences;
  const enabled = useMemo(
    () => ({
      New: newOrders,
      Preparing: preparingOrders,
      Ready: readyOrders,
      Completed: false,
    }),
    [newOrders, preparingOrders, readyOrders],
  );
  const muted = !Object.values(enabled).some(Boolean);
  const outletOrders = vendor.orders;
  const orders = outletOrders.filter((order) => enabled[order.status]);
  const previousStatuses = useRef<Map<string, VendorOrderStatus> | null>(null);
  useEffect(() => {
    const previous = previousStatuses.current;
    previousStatuses.current = new Map(
      outletOrders.map(({ ref, status }) => [ref, status]),
    );
    // The first snapshot is the outlet's existing queue. Later snapshots can
    // contain several ticket updates, which share a single chime.
    if (
      notificationSound &&
      previous &&
      outletOrders.some(
        ({ ref, status }) => enabled[status] && previous.get(ref) !== status,
      )
    ) {
      void playOrderSound();
    }
  }, [outletOrders, enabled, notificationSound]);

  useEffect(() => {
    if (!notificationSound) return;
    // A saved preference survives reloads, while browser audio permission
    // can require another gesture in the new document.
    function unlock(event: Event) {
      if (event.isTrusted) unlockOrderSound();
    }
    window.addEventListener("click", unlock, true);
    window.addEventListener("keydown", unlock, true);
    return () => {
      window.removeEventListener("click", unlock, true);
      window.removeEventListener("keydown", unlock, true);
    };
  }, [notificationSound]);
  const activity = orders
    .map((order) => `${order.ref}-${order.status}`)
    .join(",");
  const [lastSeen, setLastSeen] = useState<string | null>(null);
  const destination = useRef<"ticket" | "preferences" | null>(null);
  const unread = orders.length > 0 && activity !== lastSeen;
  return (
    <Popover
      onOpenChange={(open) => {
        if (open) setLastSeen(activity);
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          className={styles.bell}
          aria-label="Order notifications"
        >
          <span className={styles.bellIcon}>
            <Image src={`${artwork}/bell.svg`} width={28} height={30} alt="" />
            {unread && (
              <Image
                src={`${artwork}/unread.svg`}
                width={9}
                height={9}
                alt=""
                className={styles.unread}
              />
            )}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        className={styles.popover}
        align="end"
        aria-label="Order notifications"
        onCloseAutoFocus={(event) => {
          if (!destination.current) return;
          event.preventDefault();
          if (
            destination.current === "preferences" &&
            window.location.pathname === "/vendor/settings/notifications"
          ) {
            requestAnimationFrame(() =>
              document
                .querySelector<HTMLElement>(
                  '#main-content [role="tab"][data-state="active"]',
                )
                ?.focus({ preventScroll: true }),
            );
          }
          destination.current = null;
        }}
      >
        <p className={styles.popoverHeading}>Order notifications</p>
        {orders.length ? (
          <ul className={styles.alerts}>
            {orders.map((order) => (
              <li key={order.ref}>
                <PopoverClose asChild>
                  <button
                    type="button"
                    aria-label={`Open ${order.status.toLowerCase()} order ${order.ref}`}
                    onClick={() => {
                      destination.current = "ticket";
                      openTicket(order.ref);
                    }}
                  >
                    <span>
                      <strong>
                        {order.ref} · {order.status}
                      </strong>
                      <small>{order.dish}</small>
                    </span>
                    <ChevronRight aria-hidden="true" size={16} />
                  </button>
                </PopoverClose>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.popoverNote}>
            {muted
              ? "Your order notifications are paused."
              : "No matching order updates at this outlet."}
          </p>
        )}
        <div className={styles.accountLinks}>
          <PopoverClose asChild>
            <Link
              href="/vendor/settings/notifications"
              onNavigate={() => {
                destination.current = "preferences";
              }}
            >
              <Settings size={15} aria-hidden="true" /> Notification preferences
            </Link>
          </PopoverClose>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function VendorTopbar({
  vendor,
  today,
  greeting,
  openTicket,
  section,
  hasDashboard,
  switcherOpen,
  onSwitcherOpenChange,
}: {
  vendor: VendorChromeData;
  today: string;
  greeting: string;
  openTicket: (ref: string) => void;
  section: (typeof navItems)[number];
  hasDashboard: boolean;
  switcherOpen: boolean;
  onSwitcherOpenChange: (open: boolean) => void;
}) {
  const leavingAccountMenu = useRef(false);
  const { profile, verification } = vendor.settings;
  const accountName = [profile.firstName, profile.lastName]
    .filter(Boolean)
    .join(" ");
  const accountLabel = accountName
    ? `Account menu for ${accountName}`
    : "Account menu";
  const isDashboard = section.key === "dashboard";
  const canViewOrders =
    vendor.role !== "finance" && vendor.role !== "catalogue";
  const dateLabel = formatCalendarDate(today).split(" ").slice(0, 2).join(" ");
  const workspacePicker = (
    <VendorWorkspaceSwitcher
      vendor={vendor}
      open={switcherOpen}
      onOpenChange={onSwitcherOpenChange}
    >
      <button
        type="button"
        className={styles.workspaceTrigger}
        aria-label={`Switch workspace, ${vendor.businessName}, ${vendor.outletName}`}
      >
        <span className={styles.workspaceName}>
          {isDashboard && (
            <span className={styles.business}>{vendor.businessName} · </span>
          )}
          {vendor.outletName}
        </span>
        <ChevronDown size={13} strokeWidth={1.7} aria-hidden="true" />
      </button>
    </VendorWorkspaceSwitcher>
  );
  return (
    <header className={styles.topbar}>
      <div className={styles.context}>
        <span className={styles.chef}>
          <Image
            src="/images/vendor-navigation/outlet.svg"
            width={36}
            height={36}
            alt=""
          />
        </span>
        <div className={styles.pageIdentity}>
          {isDashboard && workspacePicker}
          <h1 id="vendor-page-title" className={styles.pageTitle}>
            {isDashboard ? (
              <>
                {greeting} <span aria-hidden="true">👋</span>
              </>
            ) : (
              section.title
            )}
          </h1>
          {!isDashboard && (
            <nav aria-label="Breadcrumb" className={styles.crumbs}>
              <ol>
                <li>{workspacePicker}</li>
                {hasDashboard && (
                  <li>
                    <Link href="/vendor/dashboard">Dashboard</Link>
                  </li>
                )}
                <li aria-current="page">{section.label}</li>
              </ol>
            </nav>
          )}
        </div>
      </div>
      <div className={styles.actions}>
        <time dateTime={today} className={styles.date}>
          <Image
            src="/images/vendor-navigation/calendar.svg"
            width={18}
            height={18}
            alt=""
          />
          <span>
            <span className={styles.datePrefix}>Today · </span>
            {dateLabel}
          </span>
        </time>
        {canViewOrders && (
          <OrderNotifications
            key={vendor.selectedWorkspaceId}
            vendor={vendor}
            openTicket={openTicket}
          />
        )}
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={
                verification?.status === "verified"
                  ? accountLabel + ", verified account"
                  : accountLabel
              }
              className={styles.account}
            >
              <span className={styles.accountAvatar}>
                <VendorProfileAvatar
                  settings={vendor.settings}
                  size={47}
                  className={styles.avatar}
                />
                <VerifiedAccountBadge verification={verification} />
              </span>
              <span className={styles.accountName}>
                {accountName || "Account"}
              </span>
              <Image
                src={`${artwork}/chevron.svg`}
                className={styles.chevron}
                width={16}
                height={16}
                alt=""
              />
            </button>
          </PopoverTrigger>
          <PopoverContent
            className={styles.popover}
            align="end"
            aria-label="Account menu"
            onCloseAutoFocus={(event) => {
              if (leavingAccountMenu.current) {
                event.preventDefault();
                leavingAccountMenu.current = false;
              }
            }}
          >
            <p className={`${styles.popoverHeading} ${styles.accountIdentity}`}>
              <span>{accountName || vendor.businessName}</span>
              <VerifiedAccountBadge verification={verification} />
            </p>
            <p className={styles.accountEmail}>
              {vendor.settings.profile.email}
            </p>
            <span className={styles.role}>{VENDOR_ROLES[vendor.role]}</span>
            <div className={styles.accountLinks}>
              <PopoverClose asChild>
                <Link
                  href="/vendor/settings"
                  aria-label={`Account settings for ${vendor.businessName}`}
                  onNavigate={() => {
                    leavingAccountMenu.current =
                      window.location.pathname !== "/vendor/settings";
                  }}
                >
                  <Settings size={17} aria-hidden="true" /> Account settings
                </Link>
              </PopoverClose>
              <PopoverClose asChild>
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => {
                    leavingAccountMenu.current = true;
                    onSwitcherOpenChange(true);
                  }}
                >
                  <Store size={17} aria-hidden="true" /> Switch workspace
                </button>
              </PopoverClose>
              <form action={signOutVendor}>
                <VendorSignOutButton />
              </form>
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </header>
  );
}
