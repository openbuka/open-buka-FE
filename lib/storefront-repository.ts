import "server-only";
import {
  existingVendorDatabase,
  vendorDatabase as db,
} from "./vendor-database";
export { inVendorTransaction as inStorefrontTransaction } from "./vendor-database";
import type { VendorWorkspace, VendorType } from "./vendor-auth-types";
import type { VendorMenuItem } from "./vendor-menu";
import type { VendorOrder } from "./vendor-orders";
import { weekdays, type StorefrontSettings } from "./vendor-storefront";
import { createHash } from "node:crypto";
import type { VendorApplicationReview } from "./admin-application-types";

export type StorefrontData = {
  vendorId: string;
  workspace: VendorWorkspace;
  vendorType: VendorType;
  settings: StorefrontSettings;
  accepting: boolean;
  verified: boolean;
};
export type OutletInventory = {
  menu: VendorMenuItem[];
  orders: VendorOrder[];
  receipts: Map<string, string>;
};

export function storefrontSlug(ownerKey: string, workspace: VendorWorkspace) {
  const name = (workspace.businessName + "-" + workspace.outletName)
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 55)
    .replace(/^-+|-+$/g, "");
  return (
    "kitchen-" +
    (name || "outlet") +
    "-" +
    createHash("sha256")
      .update(ownerKey + "/" + workspace.id)
      .digest("hex")
      .slice(0, 16)
  );
}

export function draftSettings(slug: string): StorefrontSettings {
  return {
    slug,
    version: 0,
    published: false,
    story: "",
    city: "",
    neighbourhood: "",
    coverPhoto: null,
    hours: weekdays.map((day) => ({
      day,
      open: "09:00",
      close: "18:00",
      closed: false,
    })),
  };
}

export function storefrontsForOwner(owner: string): StorefrontData[] {
  return db()
    .prepare("SELECT info FROM storefronts WHERE owner = ? ORDER BY rowid")
    .all(owner)
    .map((row) => JSON.parse(String(row.info)));
}

export function readStorefront(slug: string): StorefrontData | undefined {
  const row = db()
    .prepare("SELECT info FROM storefronts WHERE slug = ?")
    .get(slug);
  return row && JSON.parse(String(row.info));
}

export function readMenu(slug: string): VendorMenuItem[] | undefined {
  const row = db()
    .prepare("SELECT menu FROM storefronts WHERE slug = ?")
    .get(slug);
  return row && JSON.parse(String(row.menu));
}

export function readOrders(slug: string): VendorOrder[] | undefined {
  const row = db()
    .prepare("SELECT orders FROM storefronts WHERE slug = ?")
    .get(slug);
  return row && JSON.parse(String(row.orders));
}

export function readInventory(slug: string): OutletInventory | undefined {
  const row = db()
    .prepare("SELECT menu, orders, receipts FROM storefronts WHERE slug = ?")
    .get(slug);
  return (
    row && {
      menu: JSON.parse(String(row.menu)),
      orders: JSON.parse(String(row.orders)),
      receipts: new Map(JSON.parse(String(row.receipts))),
    }
  );
}

export function writeInventory(slug: string, inventory: OutletInventory) {
  db()
    .prepare(
      "UPDATE storefronts SET menu = ?, orders = ?, receipts = ? WHERE slug = ?",
    )
    .run(
      JSON.stringify(inventory.menu),
      JSON.stringify(inventory.orders),
      JSON.stringify([...inventory.receipts]),
      slug,
    );
}

export function saveStorefront(
  owner: string,
  data: StorefrontData,
  initial: () => OutletInventory,
) {
  const slug = data.settings.slug;
  if (readStorefront(slug)) {
    updateStorefront(data);
    return;
  }
  const inventory = initial();
  db()
    .prepare(
      `INSERT INTO storefronts (slug, owner, workspace, published, info, menu, orders, receipts)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      slug,
      owner,
      data.workspace.id,
      Number(data.settings.published),
      JSON.stringify(data),
      JSON.stringify(inventory.menu),
      JSON.stringify(inventory.orders),
      JSON.stringify([...inventory.receipts]),
    );
}

export function updateStorefront(data: StorefrontData) {
  db()
    .prepare("UPDATE storefronts SET info = ?, published = ? WHERE slug = ?")
    .run(
      JSON.stringify(data),
      Number(data.settings.published),
      data.settings.slug,
    );
}

export function recordVendorRegistration(slug: string) {
  db()
    .prepare(
      `INSERT INTO application_events (outlet, toStatus, createdAt)
    VALUES (?, 'submitted', ?)`,
    )
    .run(slug, new Date().toISOString());
}

export function readVendorApplicationReview(
  slug: string,
): VendorApplicationReview | null {
  const row = db()
    .prepare(
      `
    SELECT COALESCE(e.toStatus, 'submitted') AS status, COALESCE(e.note, '') AS note
    FROM storefronts s LEFT JOIN application_events e ON e.outlet = s.slug
    WHERE s.slug = ? AND s.workspace LIKE '%-main' ORDER BY e.id DESC LIMIT 1
  `,
    )
    .get(slug);
  return row ? ({ ...row } as VendorApplicationReview) : null;
}

export function readPublicListings(
  slug?: string,
): { data: StorefrontData; menu: VendorMenuItem[] }[] {
  const database = existingVendorDatabase();
  if (!database) return [];
  const query = "SELECT info, menu FROM storefronts WHERE published = 1";
  const rows =
    slug === undefined
      ? database.prepare(query).all()
      : database.prepare(query + " AND slug = ?").all(slug);
  return rows.map((row) => ({
    data: JSON.parse(String(row.info)),
    menu: JSON.parse(String(row.menu)),
  }));
}

export function deleteStorefronts(owner: string) {
  db().prepare("DELETE FROM storefronts WHERE owner = ?").run(owner);
}
