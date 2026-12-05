import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { z } from "zod";

const deriveKey = promisify(scrypt);
const emailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email());
const passwordSchema = z.string().min(6).max(128);
const nameSchema = z.string().trim().max(80);
const initialized = new WeakSet();
const sessionDuration = 8 * 60 * 60 * 1000;
const attemptWindow = 15 * 60 * 1000;

function writeTransaction(db, fn) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

/** The CLI and the server use the same account schema and password encoding. */
function initialize(db) {
  if (initialized.has(db)) return;
  writeTransaction(db, () => {
    db.exec(`
    CREATE TABLE IF NOT EXISTS admin_accounts (
      email TEXT PRIMARY KEY, name TEXT NOT NULL DEFAULT '', salt TEXT NOT NULL, password_hash TEXT NOT NULL,
      id TEXT NOT NULL DEFAULT (lower(hex(randomblob(16)))),
      suspended INTEGER NOT NULL DEFAULT 0, access_version INTEGER NOT NULL DEFAULT 0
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
    const columns = db.prepare("PRAGMA table_info(admin_accounts)").all();
    if (!columns.some((column) => column.name === "name")) {
      db.exec(
        "ALTER TABLE admin_accounts ADD COLUMN name TEXT NOT NULL DEFAULT ''",
      );
    }
    if (!columns.some((column) => column.name === "id")) {
      db.exec("ALTER TABLE admin_accounts ADD COLUMN id TEXT");
    }
    if (!columns.some((column) => column.name === "suspended")) {
      db.exec(
        "ALTER TABLE admin_accounts ADD COLUMN suspended INTEGER NOT NULL DEFAULT 0",
      );
    }
    if (!columns.some((column) => column.name === "access_version")) {
      db.exec(
        "ALTER TABLE admin_accounts ADD COLUMN access_version INTEGER NOT NULL DEFAULT 0",
      );
    }
    // Older SQLite tables cannot add a column with a random default via ALTER.
    db.exec(`
      UPDATE admin_accounts SET id = lower(hex(randomblob(16))) WHERE id IS NULL;
      CREATE UNIQUE INDEX IF NOT EXISTS admin_account_id ON admin_accounts(id);
      CREATE TRIGGER IF NOT EXISTS assign_admin_id AFTER INSERT ON admin_accounts WHEN NEW.id IS NULL
      BEGIN
        UPDATE admin_accounts SET id = lower(hex(randomblob(16))) WHERE email = NEW.email;
      END;
    `);
  });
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

export async function prepareAdminPassword(password) {
  if (!passwordSchema.safeParse(password).success) {
    throw new Error("Choose a password between 6 and 128 characters.");
  }
  const salt = randomBytes(16).toString("hex");
  const hash = (await passwordKey(password, salt)).toString("hex");
  return { salt, hash };
}

export function insertAdminAccount(db, email, name, { salt, hash }) {
  const id = randomBytes(16).toString("hex");
  const created = db
    .prepare(
      `INSERT INTO admin_accounts (id, email, name, salt, password_hash) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(email) DO NOTHING RETURNING id`,
    )
    .get(id, email, name, salt, hash);
  return created ? id : null;
}

export async function provisionAdmin(db, address, password) {
  const parsed = emailSchema.safeParse(address);
  if (!parsed.success) throw new Error("Enter a valid email address.");
  initialize(db);
  const credentials = await prepareAdminPassword(password);
  if (!insertAdminAccount(db, parsed.data, "", credentials))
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
      "SELECT email, salt, password_hash, access_version FROM admin_accounts WHERE email = ?",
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
  return writeTransaction(db, () => {
    // A credential change may complete while scrypt is running.
    if (
      !db
        .prepare(
          "SELECT 1 FROM admin_accounts WHERE email = ? AND password_hash = ? AND suspended = 0 AND access_version = ?",
        )
        .get(email, account.password_hash, account.access_version)
    )
      return null;
    db.prepare("DELETE FROM admin_sessions WHERE expires_at <= ?").run(now);
    if (previousToken) revokeAdminLogin(db, previousToken);
    db.prepare(
      "INSERT INTO admin_sessions (token_hash, email, expires_at) VALUES (?, ?, ?)",
    ).run(digest(token), email, expires);
    db.prepare("DELETE FROM admin_login_attempts WHERE bucket = ?").run(bucket);
    return { token, expires };
  });
}

function sessionAccount(db, token) {
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  initialize(db);
  const row = db
    .prepare(
      `
    SELECT a.email, a.name, a.salt, a.password_hash, s.expires_at
    FROM admin_sessions AS s JOIN admin_accounts AS a ON a.email = s.email
    WHERE s.token_hash = ? AND s.expires_at > ? AND a.suspended = 0
  `,
    )
    .get(digest(token), Date.now());
  return row ?? null;
}

export function findAdminLogin(db, token) {
  const row = sessionAccount(db, token);
  return row ? { email: String(row.email), name: String(row.name) } : null;
}

export function revokeAdminLogin(db, token) {
  if (!token) return;
  initialize(db);
  db.prepare("DELETE FROM admin_sessions WHERE token_hash = ?").run(
    digest(token),
  );
}

const sessionChanged = {
  ok: false,
  error: "Your account or session has changed. Refresh and try again.",
};

async function confirmPassword(db, account, password) {
  if (typeof password !== "string" || !password.length || password.length > 128)
    return { ok: false, error: "Enter your current password." };
  const now = Date.now();
  const bucket = "reauth-" + digest(account.email);
  db.prepare("DELETE FROM admin_login_attempts WHERE expires_at <= ?").run(now);
  if (!reserveAttempt(db, bucket, now, 8))
    return { ok: false, error: "Too many attempts. Try again in 15 minutes." };
  const candidate = await passwordKey(password, account.salt);
  if (!timingSafeEqual(candidate, Buffer.from(account.password_hash, "hex")))
    return { ok: false, error: "The current password is incorrect." };
  db.prepare("DELETE FROM admin_login_attempts WHERE bucket = ?").run(bucket);
  return { ok: true };
}

// Recheck the session and password hash under the write lock after async hashing.
function commitAccountChange(db, token, account, update) {
  return writeTransaction(db, () => {
    const live = sessionAccount(db, token);
    if (
      live?.email !== account.email ||
      live.password_hash !== account.password_hash
    )
      return sessionChanged;
    return update();
  });
}

export async function updateAdminProfile(
  db,
  token,
  { name, email, currentPassword },
) {
  const address = emailSchema.safeParse(email);
  const displayName = nameSchema.safeParse(name);
  if (!address.success)
    return { ok: false, error: "Enter a valid email address." };
  if (!displayName.success)
    return {
      ok: false,
      error: "Use up to 80 characters for your display name.",
    };
  const account = sessionAccount(db, token);
  if (!account) return sessionChanged;
  const changingEmail = address.data !== account.email;
  if (changingEmail) {
    const proof = await confirmPassword(db, account, currentPassword);
    if (!proof.ok) return proof;
  }
  return commitAccountChange(db, token, account, () => {
    if (changingEmail) {
      if (
        db
          .prepare("SELECT 1 FROM admin_accounts WHERE email = ?")
          .get(address.data)
      )
        return { ok: false, error: "This email address is already in use." };
      // Sessions reference the login email. Remove them before rekeying the
      // account, then restore only this session with its original expiry.
      db.prepare("DELETE FROM admin_sessions WHERE email = ?").run(
        account.email,
      );
    }
    db.prepare(
      "UPDATE admin_accounts SET name = ?, email = ?, access_version = access_version + 1 WHERE email = ?",
    ).run(displayName.data, address.data, account.email);
    if (changingEmail) {
      db.prepare(
        "INSERT INTO admin_sessions (token_hash, email, expires_at) VALUES (?, ?, ?)",
      ).run(digest(token), address.data, account.expires_at);
    }
    return { ok: true };
  });
}

export async function changeAdminPassword(
  db,
  token,
  { currentPassword, newPassword },
) {
  if (!passwordSchema.safeParse(newPassword).success)
    return {
      ok: false,
      error: "Choose a password between 6 and 128 characters.",
    };
  const account = sessionAccount(db, token);
  if (!account) return sessionChanged;
  const proof = await confirmPassword(db, account, currentPassword);
  if (!proof.ok) return proof;
  if (currentPassword === newPassword)
    return { ok: false, error: "Choose a different new password." };
  const salt = randomBytes(16).toString("hex");
  const hash = (await passwordKey(newPassword, salt)).toString("hex");
  return commitAccountChange(db, token, account, () => {
    db.prepare(
      "UPDATE admin_accounts SET salt = ?, password_hash = ? WHERE email = ?",
    ).run(salt, hash, account.email);
    db.prepare(
      "DELETE FROM admin_sessions WHERE email = ? AND token_hash != ?",
    ).run(account.email, digest(token));
    return { ok: true };
  });
}
