import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  MessageSquareText,
} from "lucide-react";
import { StatusPill } from "@/components/workspace/records";
import {
  applicationStatusLabels,
  type AdminActivity,
} from "@/lib/admin-application-types";
import { reviewEvents } from "./review-events";
import styles from "./activity-timeline.module.css";

const localDay = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Africa/Lagos",
});
const localTime = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Lagos",
});

export function ActivityTimeline({ events }: { events: AdminActivity[] }) {
  const days = Map.groupBy(events, (event) =>
    localDay.format(new Date(event.createdAt)),
  );
  return (
    <div className={styles.feed}>
      {Array.from(days, ([day, entries]) => (
        <section key={day} className={styles.day} aria-label={day}>
          <h3 className={styles.date}>
            <CalendarDays size={14} aria-hidden="true" />
            {day}
          </h3>
          <ol className={styles.timeline}>
            {entries.map((event) => {
              const { icon: Icon, tone } = reviewEvents[event.toStatus];
              return (
                <li key={event.id} className={styles.entry}>
                  <span
                    className={styles.marker}
                    data-status={event.toStatus}
                    aria-hidden="true"
                  >
                    <Icon size={16} />
                  </span>
                  <div className={styles.body}>
                    <div className={styles.heading}>
                      <h4>
                        <Link
                          href={{
                            pathname: "/admin/applications",
                            query: { application: event.applicationId },
                          }}
                        >
                          <span>{event.businessName}</span>
                          <ArrowUpRight size={14} aria-hidden="true" />
                        </Link>
                      </h4>
                      <time dateTime={event.createdAt}>
                        {localTime.format(new Date(event.createdAt))} WAT
                      </time>
                    </div>
                    <div className={styles.transition}>
                      <span>{applicationStatusLabels[event.fromStatus]}</span>
                      <ArrowRight size={13} aria-hidden="true" />
                      <span className="sr-only">to</span>
                      <StatusPill tone={tone}>
                        {applicationStatusLabels[event.toStatus]}
                      </StatusPill>
                    </div>
                    <p className={styles.actor}>Reviewed by {event.actor}</p>
                    {event.note && (
                      <div
                        className={styles.note}
                        role="note"
                        aria-label="Review note"
                      >
                        <MessageSquareText size={14} aria-hidden="true" />
                        <p>{event.note}</p>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
