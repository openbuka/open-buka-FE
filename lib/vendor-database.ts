import "server-only";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";

let connection: DatabaseSync | undefined;
export function vendorDatabase() {
  if (connection) return connection;
  const file =
    process.env.OPENBUKA_STOREFRONT_DB ||
    join(process.cwd(), ".openbuka", "storefronts.sqlite");
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  const database = new DatabaseSync(file);
  database.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS storefronts (
      slug TEXT PRIMARY KEY, owner TEXT NOT NULL, workspace TEXT NOT NULL,
      published INTEGER NOT NULL, info TEXT NOT NULL, menu TEXT NOT NULL,
      orders TEXT NOT NULL, receipts TEXT NOT NULL,
      UNIQUE(owner, workspace)
    );
    CREATE INDEX IF NOT EXISTS storefront_visibility ON storefronts(published);
    CREATE TABLE IF NOT EXISTS supply_partners (
      outlet TEXT NOT NULL REFERENCES storefronts(slug) ON DELETE CASCADE,
      id TEXT NOT NULL, name TEXT NOT NULL COLLATE NOCASE, kind TEXT NOT NULL,
      contactName TEXT NOT NULL, phone TEXT NOT NULL, email TEXT NOT NULL, notes TEXT NOT NULL,
      archived INTEGER NOT NULL DEFAULT 0, version INTEGER NOT NULL DEFAULT 1,
      PRIMARY KEY(outlet, id), UNIQUE(outlet, name, kind)
    );
    CREATE TABLE IF NOT EXISTS stock_items (
      outlet TEXT NOT NULL REFERENCES storefronts(slug) ON DELETE CASCADE,
      id TEXT NOT NULL, name TEXT NOT NULL COLLATE NOCASE, kind TEXT NOT NULL, unit TEXT NOT NULL,
      reorderMilli INTEGER NOT NULL CHECK(reorderMilli >= 0), version INTEGER NOT NULL DEFAULT 1,
      PRIMARY KEY(outlet, id), UNIQUE(outlet, name, kind)
    );
    CREATE TABLE IF NOT EXISTS stock_movements (
      outlet TEXT NOT NULL, id TEXT NOT NULL, itemId TEXT NOT NULL, partnerId TEXT,
      kind TEXT NOT NULL, deltaMilli INTEGER NOT NULL CHECK(deltaMilli != 0),
      itemName TEXT NOT NULL, unit TEXT NOT NULL, partnerName TEXT, note TEXT NOT NULL,
      createdAt TEXT NOT NULL, PRIMARY KEY(outlet, id),
      FOREIGN KEY(outlet, itemId) REFERENCES stock_items(outlet, id) ON DELETE CASCADE,
      FOREIGN KEY(outlet, partnerId) REFERENCES supply_partners(outlet, id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS stock_by_item ON stock_movements(outlet, itemId);
    CREATE INDEX IF NOT EXISTS stock_by_partner ON stock_movements(outlet, partnerId);
  `);
  connection = database;
  return database;
}

export function inVendorTransaction<T>(callback: () => T, readOnly = false): T {
  const database = vendorDatabase();
  database.exec(readOnly ? "BEGIN" : "BEGIN IMMEDIATE");
  try {
    const result = callback();
    database.exec("COMMIT");
    return result;
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}
