import "server-only";
import { vendorDatabase } from "./vendor-database";

type MarketplaceKind = "vendor" | "foodie";
type AccountProfile = { name?: string; email?: string; phone?: string };

// Subjects come from the identity provider or the vendor's stored owner-key
// digest. A shared preview email is contact information, never an owner key.
export function recordVerifiedAccount(
  kind: MarketplaceKind,
  subject: string,
  profile: AccountProfile = {},
): number | null {
  const fields = [
    profile.name ?? null,
    profile.email ?? null,
    profile.phone ?? null,
  ];
  const entry = vendorDatabase()
    .prepare(
      `INSERT INTO marketplace_accounts(kind, subject, name, email, phone)
       VALUES (?, ?, COALESCE(?, ''), COALESCE(?, ''), COALESCE(?, ''))
       ON CONFLICT(kind, subject) DO UPDATE SET
         name = COALESCE(?, name),
         email = COALESCE(?, email),
         phone = COALESCE(?, phone)
       WHERE suspended = 0
       RETURNING access_version`,
    )
    .get(kind, subject, ...fields, ...fields);
  return entry ? Number(entry.access_version) : null;
}

export function getAccountAccessVersion(
  kind: MarketplaceKind,
  subject: string,
): number | null {
  const row = vendorDatabase()
    .prepare(
      "SELECT suspended, access_version FROM marketplace_accounts WHERE kind = ? AND subject = ?",
    )
    .get(kind, subject);
  return row && !row.suspended ? Number(row.access_version) : null;
}

export function vendorWorkspacePreference(owner: string) {
  const row = vendorDatabase()
    .prepare(
      `
    SELECT last_workspace, default_workspace FROM vendor_workspace_preferences p
    JOIN marketplace_accounts a ON a.id = p.account_id
    WHERE a.kind = 'vendor' AND a.subject = ?
  `,
    )
    .get(owner);
  return {
    last: typeof row?.last_workspace === "string" ? row.last_workspace : null,
    pinned:
      typeof row?.default_workspace === "string" ? row.default_workspace : null,
  };
}

// Opening an outlet updates the last visit. Only an explicit pin or unpin changes the default.
export function rememberVendorWorkspace(
  owner: string,
  workspaceId: string,
  pin?: boolean,
) {
  vendorDatabase()
    .prepare(
      `
    INSERT INTO vendor_workspace_preferences (account_id, last_workspace, default_workspace)
    SELECT id, ?, ? FROM marketplace_accounts WHERE kind = 'vendor' AND subject = ? AND suspended = 0
    ON CONFLICT(account_id) DO UPDATE SET last_workspace = excluded.last_workspace,
      default_workspace = CASE WHEN ? THEN excluded.default_workspace ELSE default_workspace END
  `,
    )
    .run(
      workspaceId,
      pin ? workspaceId : null,
      owner,
      Number(pin !== undefined),
    );
}

export function storeFoodieSessionVersion(
  subject: string,
  tokenDigest: string,
  version: number,
  expiresAtMs: number,
): boolean {
  const db = vendorDatabase();
  db.prepare("DELETE FROM foodie_session_access WHERE expires_at <= ?").run(
    Date.now(),
  );
  // A moderator may have changed access since the issuer verified the OTP.
  const result = db
    .prepare(
      `
    INSERT INTO foodie_session_access(token_digest, account_id, access_version, expires_at)
    SELECT ?, id, access_version, ? FROM marketplace_accounts
    WHERE kind = 'foodie' AND subject = ? AND suspended = 0 AND access_version = ?
    ON CONFLICT(token_digest) DO UPDATE SET
      account_id = excluded.account_id, access_version = excluded.access_version,
      expires_at = excluded.expires_at
    RETURNING access_version
  `,
    )
    .get(tokenDigest, expiresAtMs, subject, version);
  return Boolean(result);
}

export function getFoodieSessionVersion(
  subject: string,
  email: string,
  tokenDigest: string,
): number | null {
  const account = vendorDatabase()
    .prepare(
      `
    SELECT a.access_version FROM marketplace_accounts a
    LEFT JOIN foodie_session_access s ON s.token_digest = ?
    WHERE a.kind = 'foodie' AND a.subject = ? AND lower(a.email) = ? AND a.suspended = 0 AND (
      (s.account_id = a.id AND s.access_version = a.access_version AND s.expires_at > ?)
      OR (s.token_digest IS NULL AND a.access_version = 0)
    )
  `,
    )
    .get(tokenDigest, subject, email, Date.now());
  return account ? Number(account.access_version) : null;
}

export function removeVendorAccount(owner: string) {
  vendorDatabase()
    .prepare(
      "DELETE FROM marketplace_accounts WHERE kind = 'vendor' AND subject = ?",
    )
    .run(owner);
}
