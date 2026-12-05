import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { UserManagementError } from "./user-management-error";
import { vendorDatabase } from "./vendor-database";

type Profile = { name: string; email: string };

const identityDigest = (identity: string) =>
  createHash("sha256").update(identity).digest("hex");

function checkAvailable(email: string, id = "") {
  const existing = vendorDatabase()
    .prepare(
      "SELECT 1 FROM marketplace_accounts WHERE kind = 'foodie' AND lower(email) = ? AND id != ?",
    )
    .get(email, id);
  if (existing)
    throw new UserManagementError("A foodie with this email already exists.");
}

export function createManagedFoodie({ name, email }: Profile) {
  checkAvailable(email);
  // A fresh OTP must bind the issuer identity before this account can be used.
  const row = vendorDatabase()
    .prepare(
      `
    INSERT INTO marketplace_accounts(kind, subject, name, email, access_version)
    VALUES ('foodie', ?, ?, ?, 1) RETURNING id
  `,
    )
    .get("pending:" + randomUUID(), name, email);
  return String(row!.id);
}

function retireIdentity(subject: string, email: string) {
  const retire = vendorDatabase().prepare(
    "INSERT OR IGNORE INTO retired_foodie_identities (digest) VALUES (?)",
  );
  retire.run(identityDigest("email:" + email.toLowerCase()));
  if (subject.startsWith("id:")) retire.run(identityDigest(subject));
}

function foodieById(id: string) {
  const row = vendorDatabase()
    .prepare(
      "SELECT subject, email FROM marketplace_accounts WHERE id = ? AND kind = 'foodie'",
    )
    .get(id);
  if (!row) throw new UserManagementError("This account no longer exists.");
  return { subject: String(row.subject), email: String(row.email) };
}

export function updateManagedFoodie(id: string, { name, email }: Profile) {
  const current = foodieById(id);
  let subject = current.subject;
  if (email !== current.email.toLowerCase()) {
    checkAvailable(email, id);
    retireIdentity(subject, current.email);
    subject = "pending:" + randomUUID();
  }
  vendorDatabase()
    .prepare(
      `
    UPDATE marketplace_accounts SET subject = ?, email = ?, name = ?, access_version = access_version + 1
    WHERE id = ? AND kind = 'foodie'
  `,
    )
    .run(subject, email, name, id);
}

export function deleteManagedFoodie(id: string) {
  const current = foodieById(id);
  retireIdentity(current.subject, current.email);
  vendorDatabase()
    .prepare(
      "DELETE FROM marketplace_accounts WHERE id = ? AND kind = 'foodie'",
    )
    .run(id);
}

// The caller holds the write lock and has verified the email and subject with the issuer.
export function resolveVerifiedFoodie(
  subject: string,
  email: string,
  freshOtp: boolean,
): number | null {
  const db = vendorDatabase();
  const bound = db
    .prepare(
      "SELECT email, suspended, access_version FROM marketplace_accounts WHERE kind = 'foodie' AND subject = ?",
    )
    .get(subject);
  if (bound)
    return !bound.suspended && String(bound.email).toLowerCase() === email
      ? Number(bound.access_version)
      : null;

  const known = db
    .prepare(
      "SELECT id, subject, suspended FROM marketplace_accounts WHERE kind = 'foodie' AND lower(email) = ?",
    )
    .all(email);
  if (known.length) {
    const account = known[0];
    // An OTP can claim an admin-created record or upgrade an older email-only identity.
    if (
      known.length !== 1 ||
      !freshOtp ||
      account.suspended ||
      !(
        String(account.subject).startsWith("pending:") ||
        account.subject === "email:" + email
      )
    )
      return null;
    const claimed = db
      .prepare(
        `
      UPDATE marketplace_accounts SET subject = ?, access_version = MAX(1, access_version)
      WHERE id = ? RETURNING access_version
    `,
      )
      .get(subject, account.id);
    return Number(claimed!.access_version);
  }
  const retired = db
    .prepare("SELECT 1 FROM retired_foodie_identities WHERE digest IN (?, ?)")
    .get(identityDigest(subject), identityDigest("email:" + email));
  if (retired) return null;
  // Existing patrons can still enrol on their first verified visit to OpenBuka.
  db.prepare(
    "INSERT INTO marketplace_accounts(kind, subject, email) VALUES ('foodie', ?, ?)",
  ).run(subject, email);
  return 0;
}
