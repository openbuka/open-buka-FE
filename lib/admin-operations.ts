import "server-only";
import { requireAdminSession } from "./admin-session";
import { inVendorTransaction, vendorDatabase } from "./vendor-database";
import type {
  AdminActivity,
  AdminActivityFilter,
  AdminApplication,
  ApplicationStatus,
} from "./admin-application-types";

// Older registered outlets have a workspace but no recorded submission date.
const registeredOutlets = `
  FROM storefronts s
  LEFT JOIN application_events submitted ON submitted.outlet = s.slug AND submitted.toStatus = 'submitted'
  LEFT JOIN application_events latest ON latest.id = (
    SELECT MAX(id) FROM application_events WHERE outlet = s.slug
  )
  WHERE s.workspace LIKE '%-main'`;
const applications = `
  SELECT s.slug AS id,
         json_extract(s.info, '$.workspace.businessName') AS businessName,
         json_extract(s.info, '$.workspace.outletName') AS outletName,
         json_extract(s.info, '$.vendorType') AS vendorType,
         submitted.createdAt AS submittedAt,
         COALESCE(latest.toStatus, 'submitted') AS status,
         CASE WHEN latest.actor IS NOT NULL THEN latest.createdAt END AS reviewedAt,
         latest.actor AS reviewedBy,
         COALESCE(latest.note, '') AS note
  ${registeredOutlets}`;
const applicationOrder =
  " ORDER BY submittedAt DESC, businessName COLLATE NOCASE, s.slug";
const eventSource = `
  FROM application_events e JOIN storefronts s ON s.slug = e.outlet
  WHERE e.actor IS NOT NULL`;
const activity = `
  SELECT CAST(e.id AS TEXT) AS id, e.outlet AS applicationId,
         json_extract(s.info, '$.workspace.businessName') AS businessName,
         e.fromStatus, e.toStatus, e.actor, e.note, e.createdAt
  ${eventSource}`;

export async function getAdminApplications(): Promise<AdminApplication[]> {
  await requireAdminSession();
  return vendorDatabase()
    .prepare(applications + applicationOrder)
    .all()
    .map((row) => ({ ...row }) as AdminApplication);
}

export async function getAdminActivity(
  search: string,
  requestedPage: number,
  requestedAction = "all",
) {
  await requireAdminSession();
  const candidate = requestedAction.trim().toLowerCase();
  const action: AdminActivityFilter =
    candidate === "in_review" ||
    candidate === "approved" ||
    candidate === "declined"
      ? candidate
      : "all";
  const query = search.trim().slice(0, 160);
  const searchFilter = query
    ? ` AND instr(lower(
    json_extract(s.info, '$.workspace.businessName') || char(10) || e.actor || char(10) ||
    e.note || char(10) || replace(e.fromStatus, '_', ' ') || char(10) || replace(e.toStatus, '_', ' ')
  ), lower(?)) > 0`
    : "";
  const pageSize = 25;
  return inVendorTransaction(() => {
    const db = vendorDatabase();
    const params = query ? [query] : [];
    const row = db
      .prepare(
        `SELECT COUNT(*) AS total,
        COUNT(*) FILTER (WHERE e.toStatus = 'in_review') AS in_review,
        COUNT(*) FILTER (WHERE e.toStatus = 'approved') AS approved,
        COUNT(*) FILTER (WHERE e.toStatus = 'declined') AS declined
        ${eventSource} ${searchFilter}`,
      )
      .get(...params)!;
    const counts = {
      all: Number(row.total),
      in_review: Number(row.in_review),
      approved: Number(row.approved),
      declined: Number(row.declined),
    };
    const total = counts[action];
    const pages = Math.max(1, Math.ceil(total / pageSize));
    const page =
      Number.isSafeInteger(requestedPage) && requestedPage > 0
        ? Math.min(requestedPage, pages)
        : 1;
    const actionFilter = action === "all" ? "" : " AND e.toStatus = ?";
    if (action !== "all") params.push(action);
    const select = db.prepare(
      activity +
        searchFilter +
        actionFilter +
        " ORDER BY e.id DESC LIMIT ? OFFSET ?",
    );
    const events = select
      .all(...params, pageSize, (page - 1) * pageSize)
      .map((row) => ({ ...row }) as AdminActivity);
    return { events, total, query, action, counts, page, pages };
  }, true);
}

export async function getAdminOverview() {
  await requireAdminSession();
  return inVendorTransaction(() => {
    const db = vendorDatabase();
    const counts = db
      .prepare(
        `SELECT COUNT(*) AS vendorCount,
        COUNT(*) FILTER (WHERE s.published = 1) AS publishedCount,
        COUNT(*) FILTER (WHERE COALESCE(latest.toStatus, 'submitted') = 'submitted') AS submittedCount,
        COUNT(*) FILTER (WHERE latest.toStatus = 'in_review') AS inReviewCount
        ${registeredOutlets}`,
      )
      .get()!;
    const queue = db
      .prepare(
        applications +
          " AND COALESCE(latest.toStatus, 'submitted') IN ('in_review', 'submitted')" +
          applicationOrder +
          " LIMIT 5",
      )
      .all()
      .map((row) => ({ ...row }) as AdminApplication);
    const recent = db
      .prepare(activity + " ORDER BY e.id DESC LIMIT 5")
      .all()
      .map((row) => ({ ...row }) as AdminActivity);
    return {
      vendorCount: Number(counts.vendorCount),
      publishedCount: Number(counts.publishedCount),
      submittedCount: Number(counts.submittedCount),
      inReviewCount: Number(counts.inReviewCount),
      queue,
      activity: recent,
    };
  }, true);
}

export async function reviewApplication(data: FormData) {
  const admin = await requireAdminSession();
  const id = data.get("id");
  const expected = data.get("expected");
  const next = data.get("decision");
  const text = data.get("note") ?? "";
  if (
    typeof id !== "string" ||
    typeof text !== "string" ||
    !(
      (expected === "submitted" && next === "in_review") ||
      (expected === "in_review" && (next === "approved" || next === "declined"))
    )
  ) {
    return { ok: false, error: "Choose an available review action." } as const;
  }
  const note = text.trim();
  if (note.length > 800 || (next === "declined" && !note)) {
    return {
      ok: false,
      error:
        note.length > 800
          ? "Use up to 800 characters for the review note."
          : "Enter a review note explaining the decision.",
    } as const;
  }
  return inVendorTransaction(() => {
    const db = vendorDatabase();
    const current = db.prepare(applications + " AND s.slug = ?").get(id);
    if (!current || current.status !== expected) {
      return {
        ok: false,
        error:
          "The application has changed. Close this review and reopen the latest details.",
      } as const;
    }
    db.prepare(
      `INSERT INTO application_events (outlet, fromStatus, toStatus, actor, note, createdAt)
      VALUES (?, ?, ?, ?, ?, ?)`,
    ).run(id, expected, next, admin.email, note, new Date().toISOString());
    return { ok: true, status: next as ApplicationStatus } as const;
  });
}
