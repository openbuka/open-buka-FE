import "server-only";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync, statSync } from "node:fs";
import { dirname } from "node:path";
import { vendorDatabasePath } from "./vendor-database-path.mjs";

let connection: DatabaseSync | undefined;
export function vendorDatabase() {
  if (connection) return connection;
  const file = vendorDatabasePath();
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
    CREATE TABLE IF NOT EXISTS marketplace_accounts (
      id TEXT PRIMARY KEY NOT NULL DEFAULT (lower(hex(randomblob(16)))),
      kind TEXT NOT NULL CHECK(kind IN ('vendor', 'foodie')), subject TEXT NOT NULL,
      name TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '', phone TEXT NOT NULL DEFAULT '',
      suspended INTEGER NOT NULL DEFAULT 0 CHECK(suspended IN (0, 1)),
      access_version INTEGER NOT NULL DEFAULT 0,
      UNIQUE(kind, subject)
    );
    CREATE TABLE IF NOT EXISTS managed_vendor_logins (
      account_id TEXT PRIMARY KEY REFERENCES marketplace_accounts(id) ON DELETE CASCADE,
      email TEXT NOT NULL COLLATE NOCASE UNIQUE,
      contact_email TEXT
    );
    CREATE TABLE IF NOT EXISTS retired_vendor_owners (
      owner TEXT PRIMARY KEY
    );
    CREATE TABLE IF NOT EXISTS vendor_workspace_preferences (
      account_id TEXT PRIMARY KEY REFERENCES marketplace_accounts(id) ON DELETE CASCADE,
      last_workspace TEXT NOT NULL, default_workspace TEXT
    );
    CREATE TABLE IF NOT EXISTS foodie_session_access (
      token_digest TEXT PRIMARY KEY,
      account_id TEXT NOT NULL REFERENCES marketplace_accounts(id) ON DELETE CASCADE,
      access_version INTEGER NOT NULL,
      expires_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS foodie_session_expiry ON foodie_session_access(expires_at);
    CREATE TABLE IF NOT EXISTS retired_foodie_identities (
      digest TEXT PRIMARY KEY
    );
    CREATE TRIGGER IF NOT EXISTS reject_retired_storefront BEFORE INSERT ON storefronts
    WHEN EXISTS (SELECT 1 FROM retired_vendor_owners WHERE owner = NEW.owner)
    BEGIN
      SELECT RAISE(ABORT, 'The vendor account was deleted.');
    END;
    CREATE TRIGGER IF NOT EXISTS register_storefront_owner AFTER INSERT ON storefronts
    WHEN NEW.workspace LIKE '%-main'
    BEGIN
      INSERT INTO marketplace_accounts(kind, subject) VALUES ('vendor', NEW.owner)
        ON CONFLICT(kind, subject) DO NOTHING;
    END;
    INSERT INTO marketplace_accounts(kind, subject)
      SELECT DISTINCT 'vendor', s.owner FROM storefronts s
      WHERE s.workspace LIKE '%-main' AND NOT EXISTS(
        SELECT 1 FROM marketplace_accounts a WHERE a.kind = 'vendor' AND a.subject = s.owner
      )
      ON CONFLICT(kind, subject) DO NOTHING;
    CREATE TABLE IF NOT EXISTS application_events (
      id INTEGER PRIMARY KEY,
      outlet TEXT NOT NULL REFERENCES storefronts(slug) ON DELETE CASCADE,
      fromStatus TEXT,
      toStatus TEXT NOT NULL,
      actor TEXT,
      note TEXT NOT NULL DEFAULT '',
      createdAt TEXT NOT NULL,
      CHECK (
        (fromStatus IS NULL AND toStatus = 'submitted' AND actor IS NULL) OR
        (fromStatus IS NOT NULL AND actor IS NOT NULL AND (
          (fromStatus = 'submitted' AND toStatus = 'in_review') OR
          (fromStatus = 'in_review' AND toStatus IN ('approved', 'declined'))
        ))
      ),
      UNIQUE(outlet, toStatus)
    );
    CREATE INDEX IF NOT EXISTS application_event_order ON application_events(outlet, id DESC);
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

export function existingVendorDatabase() {
  if (connection) return connection;
  const file = vendorDatabasePath();
  if (file === ":memory:") return null;
  // Anonymous catalogue reads must work before the first outlet creates the DB.
  try {
    statSync(file);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
  return vendorDatabase();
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
