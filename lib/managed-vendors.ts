import "server-only";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { PREVIEW_EMAIL, type VendorWorkspace } from "./vendor-auth-types";
import { vendorDatabase } from "./vendor-database";
import { removeVendorAccount } from "./user-registry";
import { UserManagementError } from "./user-management-error";
import * as listings from "./storefront-repository";

type VendorContact = { name: string; email: string; phone?: string };

// The account ID is only resolved after the email issuer verifies the challenge.
// This namespace cannot be accepted by the preview browser-key parser.
export function managedOwnerKey(id: string) {
  return "managed:" + id;
}

export function managedVendorForLogin(email: string) {
  const row = vendorDatabase()
    .prepare(
      `SELECT a.id, a.access_version FROM managed_vendor_logins l
      JOIN marketplace_accounts a ON a.id = l.account_id
      WHERE l.email = ? AND a.kind = 'vendor' AND a.suspended = 0`,
    )
    .get(email);
  return row && { id: String(row.id), version: Number(row.access_version) };
}

export function retiredVendorOwner(owner: string) {
  return Boolean(
    vendorDatabase()
      .prepare("SELECT 1 FROM retired_vendor_owners WHERE owner = ?")
      .get(owner),
  );
}

export function vendorContact(owner: string) {
  const row = vendorDatabase()
    .prepare(
      `SELECT a.name, COALESCE(l.contact_email, a.email) AS email, a.phone
      FROM marketplace_accounts a LEFT JOIN managed_vendor_logins l ON l.account_id = a.id
      WHERE a.kind = 'vendor' AND a.subject = ?`,
    )
    .get(owner);
  return (
    row && {
      name: String(row.name),
      email: String(row.email),
      phone: String(row.phone),
    }
  );
}

export function saveManagedContactEmail(id: string, email: string) {
  vendorDatabase()
    .prepare(
      "UPDATE managed_vendor_logins SET contact_email = NULLIF(?, email) WHERE account_id = ?",
    )
    .run(email, id);
}

function checkLoginEmail(email: string, id = "") {
  if (!email || email === PREVIEW_EMAIL)
    throw new UserManagementError("Use the vendor’s own sign-in email.");
  const duplicate = vendorDatabase()
    .prepare(
      "SELECT 1 FROM managed_vendor_logins WHERE email = ? AND account_id != ?",
    )
    .get(email, id);
  if (duplicate)
    throw new UserManagementError("A vendor already signs in with this email.");
}

// The admin mutation owns the transaction for account, workspace, and review queue writes.
export function createManagedVendor({
  name,
  email,
  phone = "",
  businessName,
}: VendorContact & { businessName: string }) {
  email = email.trim().toLowerCase();
  checkLoginEmail(email);
  const db = vendorDatabase();
  const id = randomBytes(16).toString("hex");
  const ownerKey = managedOwnerKey(id);
  const owner = createHash("sha256").update(ownerKey).digest("hex");
  db.prepare(
    "INSERT INTO marketplace_accounts(id, kind, subject, name, email, phone) VALUES (?, 'vendor', ?, ?, ?, ?)",
  ).run(id, owner, name, email, phone);
  db.prepare(
    "INSERT INTO managed_vendor_logins(account_id, email) VALUES (?, ?)",
  ).run(id, email);
  const workspace: VendorWorkspace = {
    id: randomUUID() + "-main",
    businessName,
    outletName: "Main outlet",
    role: "management",
  };
  const slug = listings.storefrontSlug(ownerKey, workspace);
  listings.saveStorefront(
    owner,
    {
      vendorId: id,
      workspace,
      vendorType: "restaurant",
      settings: listings.draftSettings(slug),
      accepting: false,
      verified: false,
    },
    () => ({ menu: [], orders: [], receipts: new Map() }),
  );
  listings.recordVendorRegistration(slug);
  return id;
}

export function updateManagedVendor(
  id: string,
  { name, email, phone }: VendorContact,
) {
  email = email.trim().toLowerCase();
  const db = vendorDatabase();
  const managed = db
    .prepare("SELECT 1 FROM managed_vendor_logins WHERE account_id = ?")
    .get(id);
  if (managed) {
    checkLoginEmail(email, id);
    db.prepare(
      "UPDATE managed_vendor_logins SET email = ? WHERE account_id = ?",
    ).run(email, id);
  }
  db.prepare(
    `UPDATE marketplace_accounts SET name = ?, email = ?, phone = COALESCE(?, phone),
    access_version = access_version + 1 WHERE id = ? AND kind = 'vendor'`,
  ).run(name, email, phone ?? null, id);
}

export function deleteVendorOwner(owner: string) {
  const db = vendorDatabase();
  db.prepare(
    "INSERT OR IGNORE INTO retired_vendor_owners(owner) VALUES (?)",
  ).run(owner);
  listings.deleteStorefronts(owner);
  removeVendorAccount(owner);
}

export function deleteManagedVendor(id: string) {
  const row = vendorDatabase()
    .prepare(
      "SELECT subject FROM marketplace_accounts WHERE kind = 'vendor' AND id = ?",
    )
    .get(id);
  if (row) deleteVendorOwner(String(row.subject));
}
