import Link from "next/link";
import {
  ArrowRight,
  ClipboardList,
  History,
  ListChecks,
  Store,
  PanelsTopLeft,
} from "lucide-react";
import {
  StatusPill,
  WorkspaceCard,
  WorkspaceMetricCard,
} from "@/components/workspace/records";
import { getAdminOverview } from "@/lib/admin-operations";
import { applicationStatusLabels } from "@/lib/admin-application-types";
import { VENDOR_TYPES } from "@/lib/vendor-auth-types";
import styles from "@/components/admin/dashboard.module.css";

export const metadata = { title: "Admin dashboard" };

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Lagos",
  day: "numeric",
  month: "short",
  year: "numeric",
});

export default async function AdminDashboard() {
  const {
    submittedCount,
    inReviewCount,
    vendorCount,
    publishedCount,
    queue,
    activity,
  } = await getAdminOverview();
  return (
    <div className={styles.dashboard}>
      <div className={styles.metrics}>
        <WorkspaceMetricCard
          label="Awaiting review"
          value={submittedCount}
          icon={<ClipboardList size={19} />}
        />
        <WorkspaceMetricCard
          label="In review"
          value={inReviewCount}
          icon={<ListChecks size={19} />}
        />
        <WorkspaceMetricCard
          label="Registered outlets"
          value={vendorCount}
          icon={<Store size={19} />}
        />
        <WorkspaceMetricCard
          label="Published storefronts"
          value={publishedCount}
          icon={<PanelsTopLeft size={19} />}
        />
      </div>
      <div className={styles.panels}>
        <WorkspaceCard className={styles.card}>
          <header className={styles.heading}>
            <h2>Application queue</h2>
            <Link href="/admin/applications">
              All applications <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </header>
          {queue.length ? (
            <ul className={styles.list}>
              {queue.map((item) => (
                <li key={item.id}>
                  <Link
                    className={styles.entry}
                    href={{
                      pathname: "/admin/applications",
                      query: { application: item.id },
                    }}
                  >
                    <span>
                      <strong>{item.businessName}</strong>
                      <small>
                        {item.outletName} · {VENDOR_TYPES[item.vendorType]}
                      </small>
                    </span>
                    <StatusPill
                      tone={item.status === "in_review" ? "attention" : "info"}
                    >
                      {applicationStatusLabels[item.status]}
                    </StatusPill>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className={styles.empty}>
              <ClipboardList size={22} aria-hidden="true" />
              <h3>No applications awaiting review</h3>
              <p>New vendor registrations appear here.</p>
            </div>
          )}
        </WorkspaceCard>
        <WorkspaceCard className={styles.card}>
          <header className={styles.heading}>
            <h2>Recent activity</h2>
            <Link href="/admin/activity">
              View log <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </header>
          {activity.length ? (
            <ul className={styles.list}>
              {activity.map((event) => (
                <li key={event.id} className={styles.event}>
                  <span>
                    <strong>{event.businessName}</strong>
                    <small>
                      {applicationStatusLabels[event.toStatus]} · {event.actor}
                    </small>
                  </span>
                  <time dateTime={event.createdAt}>
                    {dateFormat.format(new Date(event.createdAt))}
                  </time>
                </li>
              ))}
            </ul>
          ) : (
            <div className={styles.empty}>
              <History size={22} aria-hidden="true" />
              <h3>No review activity yet</h3>
              <p>Starting or completing a review creates an entry.</p>
            </div>
          )}
        </WorkspaceCard>
      </div>
    </div>
  );
}
