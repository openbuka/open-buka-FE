import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { z } from "zod";

const deriveKey = promisify(scrypt);
const emailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email());
const initialized = new WeakSet();
const sessionDuration = 8 * 60 * 60 * 1000;
const attemptWindow = 15 * 60 * 1000;

/** The CLI and the server use the same account schema and password encoding. */
function initialize(db) {
  if (initialized.has(db)) return;
  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_accounts (
      email TEXT PRIMARY KEY, salt TEXT NOT NULL, password_hash TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS admin_sessions (
      token_hash TEXT PRIMARY KEY, email TEXT NOT NULL REFERENCES admin_accounts(email) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS admin_session_expiry ON admin_sessions(expires_at);
    CREATE TABLE IF NOT EXISTS admin_login_attempts (
      bucket TEXT PRIMARY KEY, count INTEGER NOT NULL, expires_at INTEGER NOT NULL
    );
  `);
  initialized.add(db);
}

async function passwordKey(password, salt) {
  return deriveKey(password, salt, 64, {
    N: 32768,
    r: 8,
    p: 3,
    maxmem: 64 * 1024 * 1024,
  });
}

function digest(value) {
  return createHash("sha256").update(value).digest("hex");
}

export async function provisionAdmin(db, address, password) {
  const parsed = emailSchema.safeParse(address);
  if (!parsed.success) throw new Error("Enter a valid email address.");
  if (
    typeof password !== "string" ||
    password.length < 12 ||
    password.length > 128
  ) {
    throw new Error("Choose a password between 12 and 128 characters.");
  }
  initialize(db);
  const salt = randomBytes(16).toString("hex");
  const hash = (await passwordKey(password, salt)).toString("hex");
  const created = db
    .prepare(
      `
    INSERT INTO admin_accounts (email, salt, password_hash) VALUES (?, ?, ?)
    ON CONFLICT(email) DO NOTHING RETURNING email
  `,
    )
    .get(parsed.data, salt, hash);
  if (!created)
    throw new Error("An administrator with this email already exists.");
  return parsed.data;
}

function reserveAttempt(db, bucket, now, limit) {
  return db
    .prepare(
      `
    INSERT INTO admin_login_attempts (bucket, count, expires_at) VALUES (?, 1, ?)
    ON CONFLICT(bucket) DO UPDATE SET count = count + 1 WHERE count < ?
    RETURNING count
  `,
    )
    .get(bucket, now + attemptWindow, limit);
}

export async function authenticateAdmin(db, address, password, previousToken) {
  const parsed = emailSchema.safeParse(address);
  if (
    !parsed.success ||
    typeof password !== "string" ||
    password.length < 1 ||
    password.length > 128
  )
    return null;
  initialize(db);
  const email = parsed.data;
  const now = Date.now();
  db.prepare("DELETE FROM admin_login_attempts WHERE expires_at <= ?").run(now);
  const account = db
    .prepare(
      "SELECT email, salt, password_hash FROM admin_accounts WHERE email = ?",
    )
    .get(email);
  // Unknown addresses share a bounded set of buckets. Traffic against them
  // cannot exhaust a provisioned administrator's allowance.
  const emailKey = digest(email);
  const bucket = account ? emailKey : "unknown-" + emailKey.slice(0, 1);
  if (!reserveAttempt(db, bucket, now, 8)) return null;
  // Use the same password derivation for an unknown address.
  const candidate = await passwordKey(
    password,
    account?.salt ?? "48076b9e60c2eb84102e576401e47e67",
  );
  const expected = account
    ? Buffer.from(account.password_hash, "hex")
    : Buffer.alloc(64);
  if (!timingSafeEqual(candidate, expected) || !account) return null;

  const token = randomBytes(32).toString("base64url");
  const expires = Date.now() + sessionDuration;
  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare("DELETE FROM admin_sessions WHERE expires_at <= ?").run(now);
    if (previousToken) revokeAdminLogin(db, previousToken);
    db.prepare(
      "INSERT INTO admin_sessions (token_hash, email, expires_at) VALUES (?, ?, ?)",
    ).run(digest(token), email, expires);
    db.prepare("DELETE FROM admin_login_attempts WHERE bucket = ?").run(bucket);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  return { token, expires };
}

export function findAdminLogin(db, token) {
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  initialize(db);
  const row = db
    .prepare(
      `
    SELECT a.email FROM admin_sessions AS s JOIN admin_accounts AS a ON a.email = s.email
    WHERE s.token_hash = ? AND s.expires_at > ?
  `,
    )
    .get(digest(token), Date.now());
  return row ? { email: String(row.email) } : null;
}

export function revokeAdminLogin(db, token) {
  if (!token) return;
  initialize(db);
  db.prepare("DELETE FROM admin_sessions WHERE token_hash = ?").run(
    digest(token),
  );
}
