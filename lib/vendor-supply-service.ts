import "server-only";
import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { mutateStock } from "./stock-mutations";
import { SupplyConflict } from "./supply-conflict";
import { inVendorTransaction, vendorDatabase } from "./vendor-database";
import { getVendorSupplyOutlet } from "./vendor-identity";
import { availableVendorPages, vendorHomePath } from "./vendor-navigation";
import { SESSION_COOKIE } from "./vendor-session";
import type {
  OutletSupplies,
  StockMovement,
  StockItem,
  SupplyChange,
  SupplyPartner,
  SupplyResult,
} from "./vendor-supplies";

type SupplyView = "inventory" | "suppliers";

export async function getOutletSupplies(
  view: SupplyView,
  workspaceId: string,
): Promise<OutletSupplies> {
  const outlet = getVendorSupplyOutlet(
    (await cookies()).get(SESSION_COOKIE)?.value,
  );
  if (!outlet) redirect("/vendor/workspaces");
  if (outlet.workspace.id !== workspaceId) redirect("/vendor/" + view);
  if (
    !availableVendorPages(outlet.workspace.role).some(
      (page) => page.key === view,
    )
  ) {
    redirect(vendorHomePath(outlet.workspace.role));
  }
  const { slug } = outlet;
  const directory = view === "suppliers";
  const db = vendorDatabase();
  return inVendorTransaction(() => {
    const contacts = directory
      ? "contactName, phone, email, notes"
      : "'' AS contactName, '' AS phone, '' AS email, '' AS notes";
    const partners = db
      .prepare(
        `SELECT id, kind, name, version, archived, ${contacts}
      FROM supply_partners WHERE outlet = ? ORDER BY name, id`,
      )
      .all(slug)
      .map((row) => ({
        id: String(row.id),
        kind: row.kind as SupplyPartner["kind"],
        name: String(row.name),
        version: Number(row.version),
        archived: Boolean(row.archived),
        contactName: String(row.contactName),
        email: String(row.email),
        phone: String(row.phone),
        notes: String(row.notes),
      }));
    const items = directory
      ? []
      : db
          .prepare(
            `SELECT i.id, i.kind, i.name, i.unit, i.version,
      i.reorderMilli / 1000.0 AS reorderLevel, COALESCE(SUM(m.deltaMilli), 0) / 1000.0 AS onHand
      FROM stock_items i LEFT JOIN stock_movements m ON m.outlet = i.outlet AND m.itemId = i.id
      WHERE i.outlet = ? GROUP BY i.outlet, i.id ORDER BY i.name, i.id`,
          )
          .all(slug)
          .map((row) => ({ ...row }) as StockItem);
    const movements = db
      .prepare(
        `SELECT id, kind, createdAt, itemId, itemName, unit, note,
      partnerId, partnerName, ABS(deltaMilli) / 1000.0 AS quantity
      FROM stock_movements WHERE outlet = ? ${directory ? "AND kind = 'received'" : ""}
      ORDER BY createdAt DESC, rowid DESC`,
      )
      .all(slug)
      .map((row) => ({ ...row }) as StockMovement);
    return { partners, items, movements };
  }, true);
}

function mutatePartner(
  outlet: string,
  command: Extract<SupplyChange, { type: "partner" | "archive" }>,
) {
  const db = vendorDatabase();
  if (command.id) {
    const current = db
      .prepare(
        "SELECT version FROM supply_partners WHERE outlet = ? AND id = ?",
      )
      .get(outlet, command.id);
    if (!current || current.version !== command.version) {
      throw new SupplyConflict(
        "This supplier has changed. Reopen it and try again.",
      );
    }
  }
  if (command.type === "archive") {
    db.prepare(
      "UPDATE supply_partners SET archived = ?, version = version + 1 WHERE outlet = ? AND id = ?",
    ).run(Number(command.archived), outlet, command.id);
    return;
  }
  const { name, kind, contactName, email, phone, notes } = command.details;
  const duplicate = db
    .prepare(
      "SELECT id FROM supply_partners WHERE outlet = ? AND kind = ? AND name = ?",
    )
    .get(outlet, kind, name);
  if (duplicate && duplicate.id !== command.id) {
    throw new SupplyConflict(
      "A supplier with this name and type already exists. Check the directory, including archived suppliers.",
    );
  }
  if (command.id) {
    db.prepare(
      `UPDATE supply_partners SET name = ?, kind = ?, contactName = ?, email = ?, phone = ?, notes = ?,
      version = version + 1 WHERE outlet = ? AND id = ?`,
    ).run(name, kind, contactName, email, phone, notes, outlet, command.id);
  } else {
    db.prepare(
      `INSERT INTO supply_partners (name, kind, contactName, email, phone, notes, outlet, id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(name, kind, contactName, email, phone, notes, outlet, randomUUID());
  }
}

export function changeOutletSupplies(
  token: string | undefined,
  workspaceId: string,
  command: SupplyChange,
): SupplyResult {
  const outlet = getVendorSupplyOutlet(token);
  if (!outlet || outlet.workspace.id !== workspaceId) {
    return {
      ok: false,
      error: "Your workspace changed. Open the current outlet and try again.",
    };
  }
  const view: SupplyView =
    command.type === "partner" || command.type === "archive"
      ? "suppliers"
      : "inventory";
  if (
    !availableVendorPages(outlet.workspace.role).some(
      (page) => page.key === view,
    )
  ) {
    return {
      ok: false,
      error: "Your role does not have access to this action.",
    };
  }
  try {
    inVendorTransaction(() => {
      outlet.ensureSaved();
      if (command.type === "item" || command.type === "movement")
        mutateStock(outlet.slug, command);
      else mutatePartner(outlet.slug, command);
    });
    return { ok: true };
  } catch (error) {
    if (error instanceof SupplyConflict)
      return { ok: false, error: error.message };
    throw error;
  }
}
