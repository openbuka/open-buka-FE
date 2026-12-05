import "server-only";
import type { ApplicationStatus } from "./admin-application-types";
import { requireAdminSession } from "./admin-session";
import {
  VENDOR_ROLES,
  VENDOR_TYPES,
  type VendorRole,
  type VendorType,
} from "./vendor-auth-types";
import { inVendorTransaction, vendorDatabase } from "./vendor-database";
import { menuAvailability, type VendorMenuItem } from "./vendor-menu";
import { weekdays, type StorefrontHours } from "./vendor-storefront";

export type AdminVendor = {
  slug: string;
  businessName: string;
  outletName: string;
  vendorType: VendorType | null;
  city: string;
  neighbourhood: string;
  published: boolean;
};

const summaryColumns = `
  s.slug, s.published,
  json_extract(s.info, '$.workspace.businessName') AS businessName,
  json_extract(s.info, '$.workspace.outletName') AS outletName,
  json_extract(s.info, '$.vendorType') AS vendorType,
  json_extract(s.info, '$.settings.city') AS city,
  json_extract(s.info, '$.settings.neighbourhood') AS neighbourhood`;
const registeredOutlet = "s.workspace LIKE '%-main'";
const photoPrefix = "data:image/webp;base64,";

function summary(row: Record<string, unknown>): AdminVendor {
  return {
    slug: String(row.slug),
    businessName: String(row.businessName ?? "Unnamed business"),
    outletName: String(row.outletName ?? "Unnamed outlet"),
    vendorType: Object.hasOwn(VENDOR_TYPES, String(row.vendorType))
      ? (row.vendorType as VendorType)
      : null,
    city: String(row.city ?? ""),
    neighbourhood: String(row.neighbourhood ?? ""),
    published: Boolean(row.published),
  };
}

export async function getAdminVendors(): Promise<AdminVendor[]> {
  await requireAdminSession();
  return vendorDatabase()
    .prepare(
      `SELECT ${summaryColumns} FROM storefronts s WHERE ${registeredOutlet}
      ORDER BY businessName COLLATE NOCASE NULLS LAST, outletName COLLATE NOCASE NULLS LAST, slug`,
    )
    .all()
    .map(summary);
}

export async function getAdminVendor(slug: string) {
  await requireAdminSession();
  return inVendorTransaction(() => {
    const db = vendorDatabase();
    const row = db
      .prepare(
        `SELECT ${summaryColumns},
        a.id AS accountId, a.name AS contactName, a.email AS email, a.phone AS phone,
        json_extract(s.info, '$.workspace.role') AS role,
        json_extract(s.info, '$.settings.story') AS story,
        json_extract(s.info, '$.settings.pickupAddress') AS pickupAddress,
        CASE WHEN json_type(s.info, '$.settings.hours') = 'array'
             THEN json_extract(s.info, '$.settings.hours') END AS hours,
        instr(json_extract(s.info, '$.settings.coverPhoto'), ?) = 1 AS hasCover,
        json_extract(s.info, '$.accepting') AS accepting,
        json_extract(s.info, '$.verified') AS verified,
        (SELECT e.createdAt FROM application_events e WHERE e.outlet = s.slug AND e.toStatus = 'submitted') AS submittedAt,
        COALESCE((SELECT e.toStatus FROM application_events e WHERE e.outlet = s.slug ORDER BY e.id DESC LIMIT 1), 'submitted') AS status
      FROM storefronts s LEFT JOIN marketplace_accounts a ON a.kind = 'vendor' AND a.subject = s.owner
      WHERE ${registeredOutlet} AND s.slug = ?`,
      )
      .get(photoPrefix, slug);
    if (!row) return null;
    const rows = db
      .prepare(
        `SELECT
        dish.value ->> 'id' AS id, dish.value ->> 'name' AS name,
        dish.value ->> 'category' AS category, dish.value ->> 'description' AS description,
        dish.value ->> 'price' AS price, dish.value ->> 'status' AS status,
        dish.value ->> 'portions' AS portions,
        instr(dish.value ->> 'photo', ?) = 1 AS hasPhoto
      FROM storefronts s, json_each(s.menu) dish
      WHERE s.slug = ? AND dish.type = 'object' AND dish.value ->> 'id' IS NOT NULL
      ORDER BY CAST(dish.key AS INTEGER)`,
      )
      .all(photoPrefix, slug);
    const hours: StorefrontHours[] = row.hours
      ? JSON.parse(String(row.hours))
      : [];
    return {
      ...summary(row),
      accountId: typeof row.accountId === "string" ? row.accountId : null,
      contactName: String(row.contactName ?? ""),
      email: String(row.email ?? ""),
      phone: String(row.phone ?? ""),
      role: Object.hasOwn(VENDOR_ROLES, String(row.role))
        ? VENDOR_ROLES[row.role as VendorRole]
        : null,
      status: row.status as ApplicationStatus,
      submittedAt: typeof row.submittedAt === "string" ? row.submittedAt : null,
      story: String(row.story ?? ""),
      pickupAddress: String(row.pickupAddress ?? ""),
      accepting: row.accepting === null ? null : Boolean(row.accepting),
      verified: row.verified === null ? null : Boolean(row.verified),
      hasCover: Boolean(row.hasCover),
      hours: Array.isArray(hours)
        ? weekdays.flatMap(
            (day) =>
              hours.find(
                (row) =>
                  row?.day === day && (row.closed || (row.open && row.close)),
              ) ?? [],
          )
        : [],
      menu: rows.map((dish) => ({
        id: String(dish.id),
        name: String(dish.name ?? "Unnamed dish"),
        category: String(dish.category ?? ""),
        description: String(dish.description ?? ""),
        price: typeof dish.price === "number" ? dish.price : null,
        availability: menuAvailability({
          status: dish.status as VendorMenuItem["status"],
          portions: typeof dish.portions === "number" ? dish.portions : null,
        }),
        hasPhoto: Boolean(dish.hasPhoto),
      })),
    };
  }, true);
}

export type AdminVendorDetails = NonNullable<
  Awaited<ReturnType<typeof getAdminVendor>>
>;

export async function getAdminVendorPhoto(slug: string, key: string) {
  await requireAdminSession();
  const db = vendorDatabase();
  const row =
    key === "cover"
      ? db
          .prepare(
            `SELECT json_extract(s.info, '$.settings.coverPhoto') AS photo
        FROM storefronts s WHERE ${registeredOutlet} AND s.slug = ?`,
          )
          .get(slug)
      : db
          .prepare(
            `SELECT dish.value ->> 'photo' AS photo FROM storefronts s, json_each(s.menu) dish
        WHERE ${registeredOutlet} AND s.slug = ? AND dish.type = 'object' AND dish.value ->> 'id' = ?`,
          )
          .get(slug, key);
  return typeof row?.photo === "string" && row.photo.startsWith(photoPrefix)
    ? Buffer.from(row.photo.slice(photoPrefix.length), "base64")
    : null;
}
