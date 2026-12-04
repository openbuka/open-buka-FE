import "server-only";
import { requireAdminSession } from "./admin-session";
import type { VendorType } from "./vendor-auth-types";
import { vendorDatabase } from "./vendor-database";

export type AdminVendor = {
  slug: string;
  businessName: string;
  outletName: string;
  vendorType: VendorType;
  city: string;
  neighbourhood: string;
  published: boolean;
};

export async function getAdminVendors(): Promise<AdminVendor[]> {
  await requireAdminSession();
  const rows = vendorDatabase()
    .prepare(
      `
    SELECT slug, published,
      json_extract(info, '$.workspace.businessName') AS businessName,
      json_extract(info, '$.workspace.outletName') AS outletName,
      json_extract(info, '$.vendorType') AS vendorType,
      json_extract(info, '$.settings.city') AS city,
      json_extract(info, '$.settings.neighbourhood') AS neighbourhood
    FROM storefronts
    WHERE workspace LIKE '%-main'
    ORDER BY businessName COLLATE NOCASE, outletName COLLATE NOCASE, slug
  `,
    )
    .all();
  return rows.map((row) => ({
    slug: String(row.slug),
    businessName: String(row.businessName),
    outletName: String(row.outletName),
    vendorType: row.vendorType as VendorType,
    city: String(row.city ?? ""),
    neighbourhood: String(row.neighbourhood ?? ""),
    published: Boolean(row.published),
  }));
}
