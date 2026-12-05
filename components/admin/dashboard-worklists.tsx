import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  ClipboardList,
  History,
  Inbox,
} from "lucide-react";
import { StatusPill, WorkspaceCard } from "@/components/workspace/records";
import {
  applicationStatusLabels,
  type AdminActivity,
  type AdminApplication,
} from "@/lib/admin-application-types";
import { VENDOR_TYPES } from "@/lib/vendor-auth-types";
import { reviewEvents } from "./review-events";
import styles from "./dashboard-worklists.module.css";

const timestamp = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Lagos",
});

export function DashboardWorklists({
  queue,
  activity,
}: {
  queue: AdminApplication[];
  activity: AdminActivity[];
}) {
  return (
    <div className={styles.panels}>
      <WorkspaceCard className={styles.panel}>
        <header className={styles.heading}>
          <h2>
            <ClipboardList size={18} aria-hidden="true" />
            Application queue
          </h2>
          <Link href="/admin/applications">
            All applications <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </header>
        {queue.length ? (
          <ul className={styles.queue}>
            {queue.map((item) => (
              <li key={item.id}>
                <Link
                  className={styles.entry}
                  href={{
                    pathname: "/admin/applications",
                    query: { application: item.id },
                  }}
                >
                  <span className={styles.initials} aria-hidden="true">
                    {item.businessName
                      .trim()
                      .split(/\s+/, 2)
                      .map((word) => word.charAt(0))
                      .join("")
                      .toUpperCase()}
                  </span>
                  <span className={styles.kitchen}>
                    <strong>{item.businessName}</strong>
                    <small>
                      {item.outletName} · {VENDOR_TYPES[item.vendorType]}
                    </small>
                  </span>
                  <span className={styles.status}>
                    <StatusPill
                      tone={item.status === "in_review" ? "attention" : "info"}
                    >
                      {applicationStatusLabels[item.status]}
                    </StatusPill>
                  </span>
                  <ChevronRight
                    className={styles.arrow}
                    size={16}
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className={styles.empty}>
            <span className={styles.emptyIcon}>
              <Inbox size={22} aria-hidden="true" />
            </span>
            <div>
              <h3>No applications awaiting review</h3>
              <p>New vendor registrations appear here.</p>
            </div>
          </div>
        )}
      </WorkspaceCard>
      <WorkspaceCard className={styles.panel}>
        <header className={styles.heading}>
          <h2>
            <History size={18} aria-hidden="true" />
            Recent activity
          </h2>
          <Link href="/admin/activity">
            View log <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </header>
        {activity.length ? (
          <ol className={styles.timeline}>
            {activity.map((event) => {
              const { icon: Icon, label } = reviewEvents[event.toStatus];
              return (
                <li key={event.id}>
                  <span
                    className={styles.marker}
                    data-status={event.toStatus}
                    aria-hidden="true"
                  >
                    <Icon size={15} />
                  </span>
                  <div className={styles.event}>
                    <strong>{event.businessName}</strong>
                    <p>
                      {label} · {event.actor}
                    </p>
                    <time dateTime={event.createdAt}>
                      {timestamp.format(new Date(event.createdAt))} WAT
                    </time>
                  </div>
                </li>
              );
            })}
          </ol>
        ) : (
          <div className={styles.empty}>
            <span className={styles.emptyIcon}>
              <History size={23} aria-hidden="true" />
            </span>
            <div>
              <h3>No review activity yet</h3>
              <p>Starting or completing a review creates an entry.</p>
            </div>
          </div>
        )}
      </WorkspaceCard>
    </div>
  );
}
