"use client";

import {
  useId,
  useState,
  useTransition,
  type FormEvent,
  type ReactNode,
} from "react";
import { useFormStatus } from "react-dom";
import { useRouter, useSelectedLayoutSegment } from "next/navigation";
import {
  Bell,
  Check,
  ChevronsUpDown,
  KeyRound,
  ShieldCheck,
  Star,
  Store,
  UserRound,
  Volume2,
} from "lucide-react";
import {
  setOutletAvailabilityAction,
  signOutVendor,
} from "@/app/vendor/actions";
import { saveVendorNotificationsAction } from "@/app/vendor/settings-actions";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { WorkspaceButton, WorkspaceCard } from "@/components/workspace/records";
import { VENDOR_ROLES } from "@/lib/vendor-auth-types";
import {
  applicationStatusLabels,
  type VendorApplicationReview,
} from "@/lib/admin-application-types";
import { vendorSettingsPath } from "@/lib/vendor-navigation";
import type {
  VendorSettings,
  NotificationPreferences,
} from "@/lib/vendor-settings";
import type { DashboardVendor } from "./dashboard-data";
import { AccountDeletion } from "./account-deletion";
import { playOrderSound, unlockOrderSound } from "./order-sound";
import { VendorSettingsProfile } from "./settings-profile";
import { WorkspaceSignOutButton } from "@/components/workspace/sign-out-button";
import { useVendorWorkspaceControls } from "./workspace-shell";
import styles from "./settings.module.css";

type AccountVendor = Pick<
  DashboardVendor,
  | "businessName"
  | "email"
  | "outletName"
  | "outletOpen"
  | "role"
  | "selectedWorkspaceId"
  | "settings"
> & { application: VendorApplicationReview | null };

const tabs = [
  { key: "profile", label: "Profile", icon: UserRound },
  { key: "password", label: "Password", icon: KeyRound },
  { key: "notifications", label: "Notifications", icon: Bell },
  { key: "verification", label: "Verification", icon: ShieldCheck },
  { key: "reviews", label: "Reviews", icon: Star },
] as const;

const alerts = [
  {
    key: "newOrders",
    title: "New orders",
    description: "Orders waiting to be accepted.",
  },
  {
    key: "preparingOrders",
    title: "In preparation",
    description: "Tickets the kitchen is working on.",
  },
  {
    key: "readyOrders",
    title: "Ready for handoff",
    description: "Orders ready for pickup, delivery, or table service.",
  },
  {
    key: "notificationSound",
    title: "Notification sound",
    description:
      "Play a chime for selected order updates while your workspace is open.",
  },
] as const;

function NotificationSettings({ settings }: { settings: VendorSettings }) {
  const id = useId();
  const [draft, setDraft] = useState<{
    version: number;
    choices: NotificationPreferences;
  } | null>(null);
  const [feedback, setFeedback] = useState<{ error?: string; saved?: boolean }>(
    {},
  );
  const [pending, startTransition] = useTransition();
  const choices = draft?.choices ?? settings.notifications;
  const dirty = alerts.some(
    ({ key }) => choices[key] !== settings.notifications[key],
  );
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || !dirty || pending) return;
    const data = new FormData(event.currentTarget);
    data.set("version", String(draft.version));
    data.set("notificationSound", String(draft.choices.notificationSound));
    setFeedback({});
    startTransition(async () => {
      try {
        const result = await saveVendorNotificationsAction(data);
        if (result.ok) {
          setDraft(null);
          setFeedback({ saved: true });
        } else setFeedback({ error: result.error });
      } catch {
        setFeedback({
          error: "Couldn’t save your notification preferences. Try again.",
        });
      }
    });
  }
  return (
    <WorkspaceCard className={styles.panel}>
      <header className={styles.intro}>
        <span className={styles.icon}>
          <Bell size={19} aria-hidden="true" />
        </span>
        <div>
          <h2>Order notifications</h2>
          <p>
            Choose which updates appear in the bell in your order workspaces.
          </p>
        </div>
      </header>
      <form onSubmit={save}>
        <fieldset className={styles.preferences} disabled={pending}>
          <legend className="sr-only">In-app order alerts</legend>
          {alerts.map(({ key, title, description }) => (
            <div className={styles.preference} key={key}>
              <label htmlFor={id + key}>
                <strong>{title}</strong>
                <span id={id + key + "-hint"}>{description}</span>
              </label>
              {key === "notificationSound" && (
                <WorkspaceButton
                  variant="quiet"
                  aria-label="Preview sound"
                  title="Preview sound"
                  onClick={async () => {
                    setFeedback({});
                    const played = await playOrderSound().catch(() => false);
                    if (!played)
                      setFeedback({
                        error:
                          "Couldn’t play the preview. Check your browser’s sound settings and try again.",
                      });
                  }}
                >
                  <Volume2 size={16} aria-hidden="true" />
                  <span className={styles.previewLabel}>Preview sound</span>
                </WorkspaceButton>
              )}
              <Checkbox
                id={id + key}
                name={key}
                checked={choices[key]}
                disabled={pending}
                aria-label={title}
                aria-describedby={id + key + "-hint"}
                onCheckedChange={(checked) => {
                  if (key === "notificationSound" && checked === true) {
                    void unlockOrderSound();
                  }
                  setDraft({
                    version: draft?.version ?? settings.notificationsVersion,
                    choices: { ...choices, [key]: checked === true },
                  });
                  setFeedback({});
                }}
              />
            </div>
          ))}
        </fieldset>
        <div className={styles.footer}>
          <WorkspaceButton
            type="submit"
            variant="primary"
            disabled={!dirty || pending}
          >
            {pending ? "Saving…" : "Save preferences"}
          </WorkspaceButton>
          {dirty && (
            <WorkspaceButton
              disabled={pending}
              variant="quiet"
              onClick={() => {
                setDraft(null);
                setFeedback({});
              }}
            >
              Reset changes
            </WorkspaceButton>
          )}
          <span role="status" className={styles.success}>
            {feedback.saved && (
              <>
                <Check size={15} aria-hidden="true" /> Preferences saved.
              </>
            )}
          </span>
        </div>
        {feedback.error && (
          <p role="alert" className={styles.error}>
            {feedback.error}
          </p>
        )}
      </form>
    </WorkspaceCard>
  );
}

function OutletButton({ open }: { open: boolean }) {
  const { pending } = useFormStatus();
  return (
    <WorkspaceButton type="submit" disabled={pending}>
      {pending ? "Updating…" : open ? "Pause outlet" : "Open outlet"}
    </WorkspaceButton>
  );
}

function WorkspaceAccount({
  vendor,
  onSwitchWorkspace,
}: {
  vendor: AccountVendor;
  onSwitchWorkspace: () => void;
}) {
  return (
    <aside aria-label="Workspace settings" className={styles.context}>
      <WorkspaceCard className={styles.workspace}>
        <div className={styles.intro}>
          <span className={styles.icon}>
            <Store size={19} aria-hidden="true" />
          </span>
          <h2>Current workspace</h2>
        </div>
        <h3>{vendor.businessName}</h3>
        <dl>
          <div>
            <dt>Outlet</dt>
            <dd>{vendor.outletName}</dd>
          </div>
          <div>
            <dt>Your role</dt>
            <dd>{VENDOR_ROLES[vendor.role]}</dd>
          </div>
        </dl>
        <WorkspaceButton onClick={onSwitchWorkspace} aria-haspopup="dialog">
          <ChevronsUpDown size={15} aria-hidden="true" />
          Switch workspace
        </WorkspaceButton>
        {vendor.application && (
          <div className={styles.outlet}>
            <h3>Vendor application</h3>
            <p>{applicationStatusLabels[vendor.application.status]}</p>
            {vendor.application.note && (
              <p className={styles.reviewNote}>{vendor.application.note}</p>
            )}
          </div>
        )}
        {vendor.role === "management" && (
          <div className={styles.outlet}>
            <h3>Outlet status</h3>
            <p className={styles.availability} data-open={vendor.outletOpen}>
              <span />
              {vendor.outletOpen
                ? "Open and accepting orders"
                : "Outlet paused"}
            </p>
            <form action={setOutletAvailabilityAction}>
              <input
                type="hidden"
                name="workspaceId"
                value={vendor.selectedWorkspaceId}
              />
              <input
                type="hidden"
                name="open"
                value={String(!vendor.outletOpen)}
              />
              <OutletButton open={vendor.outletOpen} />
            </form>
          </div>
        )}
        <form className={styles.signOut} action={signOutVendor}>
          <WorkspaceSignOutButton />
        </form>
      </WorkspaceCard>
      {vendor.role === "management" && (
        <AccountDeletion
          key={vendor.selectedWorkspaceId}
          workspaceId={vendor.selectedWorkspaceId}
          businessName={vendor.businessName}
        />
      )}
    </aside>
  );
}

export function VendorAccountSettings({
  vendor,
  children,
}: {
  vendor: AccountVendor;
  children: ReactNode;
}) {
  const router = useRouter();
  const { openSwitcher } = useVendorWorkspaceControls();
  const tab = useSelectedLayoutSegment() ?? "profile";
  if (!tabs.some(({ key }) => key === tab)) return children;
  return (
    <Tabs
      className={styles.settings}
      value={tab}
      activationMode="manual"
      onValueChange={(key) => {
        const next = tabs.find((item) => item.key === key);
        if (next) router.push(vendorSettingsPath(next.key), { scroll: false });
      }}
    >
      <TabsList aria-label="Account settings" className={styles.tabs}>
        {tabs.map(({ key, label, icon: Icon }) => (
          <TabsTrigger key={key} value={key} className={styles.tab}>
            <Icon size={15} strokeWidth={1.7} aria-hidden="true" />
            {label}
          </TabsTrigger>
        ))}
      </TabsList>
      <div className={styles.grid}>
        <div className={styles.body}>
          <TabsContent value="profile" forceMount className={styles.content}>
            <VendorSettingsProfile
              settings={vendor.settings}
              signInEmail={vendor.email}
            />
          </TabsContent>
          <TabsContent
            value="notifications"
            forceMount
            className={styles.content}
          >
            <NotificationSettings settings={vendor.settings} />
          </TabsContent>
          {tab === "profile" || tab === "notifications" ? (
            children
          ) : (
            <TabsContent key={tab} value={tab} className={styles.content}>
              {children}
            </TabsContent>
          )}
        </div>
        <WorkspaceAccount vendor={vendor} onSwitchWorkspace={openSwitcher} />
      </div>
    </Tabs>
  );
}
