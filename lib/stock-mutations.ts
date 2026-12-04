import "server-only";
import { randomUUID } from "node:crypto";
import { vendorDatabase } from "./vendor-database";
import { SupplyConflict } from "./supply-conflict";
import type { StockMovement, SupplyChange } from "./vendor-supplies";

type StockChange = Extract<SupplyChange, { type: "item" | "movement" }>;

function insertMovement(
  outlet: string,
  movement: Omit<StockMovement, "quantity" | "createdAt">,
  deltaMilli: number,
) {
  vendorDatabase()
    .prepare(
      `
    INSERT INTO stock_movements
      (outlet, id, itemId, partnerId, kind, deltaMilli, itemName, unit, partnerName, note, createdAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `,
    )
    .run(
      outlet,
      movement.id,
      movement.itemId,
      movement.partnerId,
      movement.kind,
      deltaMilli,
      movement.itemName,
      movement.unit,
      movement.partnerName,
      movement.note,
      new Date().toISOString(),
    );
}

function saveItem(
  outlet: string,
  change: Extract<StockChange, { type: "item" }>,
) {
  const db = vendorDatabase();
  const { name, kind, unit, reorderLevel } = change.details;
  const id = change.id ?? randomUUID();
  const reorderMilli = Math.round(reorderLevel * 1000);
  const duplicate = db
    .prepare(
      "SELECT id FROM stock_items WHERE outlet = ? AND name = ? AND kind = ? AND id <> ?",
    )
    .get(outlet, name, kind, id);
  if (duplicate)
    throw new SupplyConflict(
      "An item with this name already exists in this category.",
    );

  if (change.id) {
    const item = db
      .prepare(
        "SELECT kind, unit, version FROM stock_items WHERE outlet = ? AND id = ?",
      )
      .get(outlet, id);
    if (!item || item.version !== change.version) {
      throw new SupplyConflict(
        "This item has changed. Reopen it to edit the latest details.",
      );
    }
    if (change.openingQuantity) {
      throw new SupplyConflict(
        "Record a stock movement to change an existing balance.",
      );
    }
    if (
      (item.kind !== kind || item.unit !== unit) &&
      db
        .prepare(
          "SELECT 1 FROM stock_movements WHERE outlet = ? AND itemId = ? LIMIT 1",
        )
        .get(outlet, id)
    ) {
      throw new SupplyConflict(
        "The unit and category are fixed once stock movements have been recorded.",
      );
    }
    db.prepare(
      `UPDATE stock_items SET name = ?, kind = ?, unit = ?, reorderMilli = ?, version = version + 1
      WHERE outlet = ? AND id = ?`,
    ).run(name, kind, unit, reorderMilli, outlet, id);
    return;
  }

  db.prepare(
    `INSERT INTO stock_items (outlet, id, name, kind, unit, reorderMilli)
    VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(outlet, id, name, kind, unit, reorderMilli);
  if (change.openingQuantity > 0) {
    insertMovement(
      outlet,
      {
        id: randomUUID(),
        itemId: id,
        kind: "opening",
        itemName: name,
        unit,
        partnerId: null,
        partnerName: null,
        note: "",
      },
      Math.round(change.openingQuantity * 1000),
    );
  }
}

function moveStock(
  outlet: string,
  change: Extract<StockChange, { type: "movement" }>,
) {
  const db = vendorDatabase();
  const { requestId, itemId, kind, quantity, note, partnerId } = change;
  const received = kind === "received";
  const milli = Math.round(quantity * 1000);
  const deltaMilli = received ? milli : -milli;
  const prior = db
    .prepare(
      `SELECT itemId, kind, deltaMilli, note, partnerId
    FROM stock_movements WHERE outlet = ? AND id = ?`,
    )
    .get(outlet, requestId);
  if (prior) {
    if (
      prior.itemId === itemId &&
      prior.kind === kind &&
      prior.deltaMilli === deltaMilli &&
      prior.note === note &&
      prior.partnerId === partnerId
    )
      return;
    throw new SupplyConflict(
      "This movement reference was already used. Reopen the form to record another movement.",
    );
  }
  const item = db
    .prepare(
      "SELECT name, kind, unit FROM stock_items WHERE outlet = ? AND id = ?",
    )
    .get(outlet, itemId);
  if (!item)
    throw new SupplyConflict("This stock item is unavailable at this outlet.");
  if (kind === "sold" && item.kind !== "resale") {
    throw new SupplyConflict(
      "Only resale food and snacks can be recorded as sold.",
    );
  }
  let partnerName: string | null = null;
  if (received) {
    const partner = db
      .prepare(
        "SELECT name FROM supply_partners WHERE outlet = ? AND id = ? AND archived = 0",
      )
      .get(outlet, partnerId);
    if (!partner)
      throw new SupplyConflict(
        "Choose an active food vendor or supplier at this outlet.",
      );
    partnerName = String(partner.name);
  } else {
    if (partnerId !== null)
      throw new SupplyConflict("Choose a supplier only when receiving stock.");
    const balance = db
      .prepare(
        "SELECT COALESCE(SUM(deltaMilli), 0) AS milli FROM stock_movements WHERE outlet = ? AND itemId = ?",
      )
      .get(outlet, itemId);
    if (milli > Number(balance?.milli)) {
      throw new SupplyConflict(
        "There is not enough stock on hand for this movement.",
      );
    }
  }
  insertMovement(
    outlet,
    {
      id: requestId,
      itemId,
      kind,
      itemName: String(item.name),
      unit: String(item.unit),
      partnerId,
      partnerName,
      note,
    },
    deltaMilli,
  );
}

/** The caller holds the outlet's write transaction throughout this check and write. */
export function mutateStock(outlet: string, change: StockChange): void {
  if (change.type === "item") saveItem(outlet, change);
  else moveStock(outlet, change);
}
