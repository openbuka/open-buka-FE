import Form from "next/form";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  History,
  SearchX,
  X,
} from "lucide-react";
import { ActivityTimeline } from "@/components/admin/activity-timeline";
import { reviewEvents } from "@/components/admin/review-events";
import { SearchInput } from "@/components/ui/search-input";
import { WorkspaceButton, WorkspaceCard } from "@/components/workspace/records";
import type { AdminActivityFilter } from "@/lib/admin-application-types";
import { getAdminActivity } from "@/lib/admin-operations";
import menuPhoto from "@/public/images/status-menu.webp";
import styles from "@/components/admin/activity.module.css";

export const metadata = { title: "Activity log" };

const filters = [
  { value: "all", label: "All actions", icon: History },
  {
    value: "in_review",
    label: "Reviews started",
    icon: reviewEvents.in_review.icon,
  },
  { value: "approved", label: "Approved", icon: reviewEvents.approved.icon },
  { value: "declined", label: "Declined", icon: reviewEvents.declined.icon },
] as const;

function activityPage(search: string, action: AdminActivityFilter, page = 1) {
  const params = new URLSearchParams();
  if (search) params.set("q", search);
  if (action !== "all") params.set("action", action);
  if (page > 1) params.set("page", String(page));
  return "/admin/activity" + (params.size ? "?" + params : "");
}

export default async function ActivityPage({
  searchParams,
}: PageProps<"/admin/activity">) {
  const params = await searchParams;
  const { events, total, counts, query, action, page, pages } =
    await getAdminActivity(
      typeof params.q === "string" ? params.q : "",
      typeof params.page === "string" ? Number(params.page) : 1,
      typeof params.action === "string" ? params.action : undefined,
    );
  const filtered = Boolean(query) || action !== "all";

  return (
    <div className={styles.page}>
      <section aria-labelledby="history-heading">
        <header className={styles.intro}>
          <h2 id="history-heading">Application reviews</h2>
          {query ? (
            <p className={styles.query}>
              <span>Review actions matching “{query}”</span>
              <Link
                href={activityPage("", action)}
                scroll={false}
                aria-label="Clear search"
                title="Clear search"
              >
                <X size={16} aria-hidden="true" />
              </Link>
            </p>
          ) : (
            <p>Review actions across all outlets · All time</p>
          )}
        </header>
        <nav className={styles.filters} aria-label="Filter review actions">
          {filters.map(({ value, label, icon: Icon }) => (
            <Link
              key={value}
              href={activityPage(query, value)}
              scroll={false}
              data-action={value}
              aria-current={action === value ? "true" : undefined}
              className={styles.filter}
            >
              <span className={styles.icon}>
                <Icon size={17} aria-hidden="true" />
              </span>
              <span>{label}</span>
              <strong>{counts[value].toLocaleString("en-NG")}</strong>
            </Link>
          ))}
        </nav>
      </section>
      <WorkspaceCard className={styles.history}>
        <header className={styles.toolbar}>
          <div>
            <h2>Review timeline</h2>
            <p aria-live="polite">
              {total.toLocaleString("en-NG")}{" "}
              {total === 1 ? "action" : "actions"}
              {total > 1 && " · Newest first"}
            </p>
          </div>
          <Form
            action="/admin/activity"
            className={styles.search}
            role="search"
            aria-label="Review history"
            scroll={false}
          >
            {action !== "all" && (
              <input type="hidden" name="action" value={action} />
            )}
            <SearchInput
              key={action + ":" + query}
              name="q"
              aria-label="Search review history"
              placeholder="Search activity"
              title="Search by business, reviewer or note"
              defaultValue={query}
              maxLength={160}
            />
            <WorkspaceButton type="submit">Search</WorkspaceButton>
          </Form>
        </header>
        {events.length > 0 ? (
          <ActivityTimeline events={events} />
        ) : filtered ? (
          <div className={styles.noMatches}>
            <span className={styles.emptyIcon}>
              <SearchX size={23} aria-hidden="true" />
            </span>
            <h3>No matching activity</h3>
            <p>Try another action, business, reviewer or note.</p>
            <Link
              href="/admin/activity"
              className="ob-action ob-action--secondary"
              scroll={false}
            >
              Clear filters
            </Link>
          </div>
        ) : (
          <div className={styles.firstUse}>
            <div className={styles.emptyCopy}>
              <h3>No review activity yet</h3>
              <p>
                Start with a vendor application. Each review, decision and
                reviewer note will appear here.
              </p>
              <Link
                href="/admin/applications"
                className="ob-action ob-action--primary"
              >
                Open applications <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
            <div className={styles.photo}>
              <Image
                src={menuPhoto}
                alt=""
                fill
                sizes="(max-width: 760px) 36vw, (max-width: 1800px) 28vw, 535px"
              />
            </div>
          </div>
        )}
        {pages > 1 && (
          <nav className={styles.pagination} aria-label="Review history pages">
            <span>
              Page {page} of {pages}
            </span>
            {page > 1 && (
              <Link
                className="ob-action ob-action--secondary"
                href={activityPage(query, action, page - 1)}
              >
                <ChevronLeft size={15} aria-hidden="true" /> Previous
              </Link>
            )}
            {page < pages && (
              <Link
                className="ob-action ob-action--secondary"
                href={activityPage(query, action, page + 1)}
              >
                Next <ChevronRight size={15} aria-hidden="true" />
              </Link>
            )}
          </nav>
        )}
      </WorkspaceCard>
    </div>
  );
}
