import Form from "next/form";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SearchInput } from "@/components/ui/search-input";
import { WorkspaceCard, WorkspaceButton } from "@/components/workspace/records";
import { applicationStatusLabels } from "@/lib/admin-application-types";
import { getAdminActivity } from "@/lib/admin-operations";
import styles from "@/components/admin/activity.module.css";

export const metadata = { title: "Activity log" };

const timestamp = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Lagos",
  dateStyle: "medium",
  timeStyle: "short",
});

function activityPage(page: number, search: string) {
  const query = new URLSearchParams();
  if (search) query.set("q", search);
  if (page > 1) query.set("page", String(page));
  return "/admin/activity" + (query.size ? "?" + query.toString() : "");
}

export default async function ActivityPage({
  searchParams,
}: PageProps<"/admin/activity">) {
  const { q, page: requested } = await searchParams;
  const { events, total, query, page, pages } = await getAdminActivity(
    typeof q === "string" ? q : "",
    typeof requested === "string" ? Number(requested) : 1,
  );
  return (
    <WorkspaceCard className={styles.history}>
      <div className="ob-table-toolbar">
        <h2>Review history</h2>
        <Form
          action="/admin/activity"
          className={styles.search}
          role="search"
          aria-label="Review history"
        >
          <SearchInput
            key={query}
            name="q"
            aria-label="Search review history"
            placeholder="Search review history"
            defaultValue={query}
            maxLength={160}
          />
          <WorkspaceButton type="submit">Search</WorkspaceButton>
          {query && (
            <Link href="/admin/activity" className={styles.link}>
              Clear
            </Link>
          )}
        </Form>
      </div>
      {events.length > 0 ? (
        <ol className={styles.events}>
          {events.map((event) => (
            <li key={event.id}>
              <div className={styles.heading}>
                <h3>{event.businessName}</h3>
                <time dateTime={event.createdAt}>
                  {timestamp.format(new Date(event.createdAt))} WAT
                </time>
              </div>
              <div className={styles.transition}>
                <span>{applicationStatusLabels[event.fromStatus]}</span>
                <ArrowRight size={14} aria-hidden="true" />
                <span className="sr-only">to</span>
                <strong data-status={event.toStatus}>
                  {applicationStatusLabels[event.toStatus]}
                </strong>
              </div>
              <p className={styles.actor}>Reviewed by {event.actor}</p>
              {event.note && <p className={styles.note}>{event.note}</p>}
            </li>
          ))}
        </ol>
      ) : (
        <p className={styles.empty}>
          {query
            ? "No review actions match this search."
            : "Review actions appear here when an admin starts or decides a vendor application."}
        </p>
      )}
      {pages > 1 && (
        <nav className={styles.pagination} aria-label="Review history pages">
          <span>
            Page {page} of {pages} · {total} actions
          </span>
          {page > 1 && (
            <Link className={styles.link} href={activityPage(page - 1, query)}>
              Previous
            </Link>
          )}
          {page < pages && (
            <Link className={styles.link} href={activityPage(page + 1, query)}>
              Next
            </Link>
          )}
        </nav>
      )}
    </WorkspaceCard>
  );
}
