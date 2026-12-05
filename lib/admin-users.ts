import "server-only";
import { cookies } from "next/headers";
import { z } from "zod";
import {
  findAdminLogin,
  insertAdminAccount,
  prepareAdminPassword,
} from "./admin-credentials.mjs";
import {
  createManagedFoodie,
  deleteManagedFoodie,
  updateManagedFoodie,
} from "./managed-foodies";
import {
  createManagedVendor,
  deleteManagedVendor,
  updateManagedVendor,
} from "./managed-vendors";
import { UserManagementError } from "./user-management-error";
import { ADMIN_SESSION_COOKIE, requireAdminSession } from "./admin-session";
import { inVendorTransaction, vendorDatabase } from "./vendor-database";

export type AdminUser = {
  id: string;
  kind: "admin" | "vendor" | "foodie";
  name: string;
  email: string;
  scope: string;
  status: "active" | "suspended";
  version: number;
  isSelf: boolean;
};

type DirectoryOptions = {
  query: string;
  kind: string;
  status: string;
  page: number;
};

const directory = `
  WITH registered AS (
    SELECT DISTINCT owner, json_extract(info, '$.workspace.businessName') AS business
    FROM storefronts WHERE workspace LIKE '%-main'
  ), owners AS (
    SELECT owner, group_concat(business, ', ' ORDER BY business) AS scope FROM registered
    GROUP BY owner
  ), directory AS (
    SELECT a.id, a.kind, a.name, a.email, COALESCE(o.scope, '') AS scope,
      a.suspended, a.access_version AS version, 0 AS isSelf
    FROM marketplace_accounts a LEFT JOIN owners o ON a.kind = 'vendor' AND a.subject = o.owner
    UNION ALL
    SELECT id, 'admin', name, email, '', suspended, access_version, email = ?
    FROM admin_accounts
  )
`;

function validKind(kind: unknown): kind is AdminUser["kind"] {
  return kind === "admin" || kind === "foodie" || kind === "vendor";
}

function userFromRow(row: Record<string, string | number | null>): AdminUser {
  return {
    id: String(row.id),
    kind: row.kind as AdminUser["kind"],
    name: String(row.name),
    email: String(row.email),
    scope: String(row.scope),
    status: row.suspended ? "suspended" : "active",
    version: Number(row.version),
    isSelf: Boolean(row.isSelf),
  };
}

export async function getAdminUsers(options: DirectoryOptions) {
  const admin = await requireAdminSession();
  const conditions: string[] = [];
  const params: Array<string | number> = [admin.email];
  if (validKind(options.kind)) {
    conditions.push("kind = ?");
    params.push(options.kind);
  }
  const query = options.query.trim().slice(0, 160);
  if (query) {
    conditions.push(
      "instr(lower(name || char(10) || email || char(10) || scope || char(10) || id), lower(?)) > 0",
    );
    params.push(query);
  }
  const where =
    conditions.length > 0 ? " WHERE " + conditions.join(" AND ") : "";
  const db = vendorDatabase();
  return inVendorTransaction(() => {
    const summary = db
      .prepare(
        directory +
          "SELECT count(*) AS total, sum(suspended) AS suspended FROM directory" +
          where,
      )
      .get(...params);
    const all = Number(summary?.total ?? 0);
    const suspended = Number(summary?.suspended ?? 0);
    const counts = { all, active: all - suspended, suspended };
    const status =
      options.status === "active" || options.status === "suspended"
        ? options.status
        : "all";
    const total = counts[status];
    const statusClause =
      status === "all" ? "" : (where ? " AND" : " WHERE") + " suspended = ?";
    const rowParams =
      status === "all" ? params : [...params, Number(status === "suspended")];
    const pageSize = 25;
    const pages = Math.max(1, Math.ceil(total / pageSize));
    const page = Number.isSafeInteger(options.page)
      ? Math.min(pages, Math.max(1, options.page))
      : 1;
    const rows = db
      .prepare(
        directory +
          "SELECT * FROM directory" +
          where +
          statusClause +
          `
      ORDER BY kind, name COLLATE NOCASE, email COLLATE NOCASE, scope COLLATE NOCASE, id
      LIMIT ? OFFSET ?
    `,
      )
      .all(...rowParams, pageSize, (page - 1) * pageSize);
    return {
      users: rows.map(userFromRow),
      total,
      page,
      pages,
      counts,
    };
  }, true);
}

export type AdminUserDetails = AdminUser & {
  stores: Array<{ slug: string; business: string; outlet: string }>;
};

export async function getAdminUser(
  kind: string,
  id: string,
): Promise<AdminUserDetails | null> {
  const admin = await requireAdminSession();
  if (!validKind(kind) || !/^[a-f0-9]{32}$/.test(id)) return null;
  return inVendorTransaction(() => {
    const db = vendorDatabase();
    const row = db
      .prepare(directory + "SELECT * FROM directory WHERE kind = ? AND id = ?")
      .get(admin.email, kind, id);
    if (!row) return null;
    const stores =
      kind === "vendor"
        ? db
            .prepare(
              `
      SELECT s.slug, json_extract(s.info, '$.workspace.businessName') AS business,
        json_extract(s.info, '$.workspace.outletName') AS outlet
      FROM marketplace_accounts a JOIN storefronts s ON s.owner = a.subject
      WHERE a.kind = 'vendor' AND a.id = ? AND s.workspace LIKE '%-main'
      ORDER BY business COLLATE NOCASE, outlet COLLATE NOCASE, s.slug
    `,
            )
            .all(id)
            .map((store) => ({
              slug: String(store.slug),
              business: String(store.business ?? "Unnamed business"),
              outlet: String(store.outlet ?? "Unnamed outlet"),
            }))
        : [];
    return { ...userFromRow(row), stores };
  }, true);
}

type Kind = AdminUser["kind"];
type Target = {
  id: string;
  kind: Kind;
  name: string;
  email: string;
  suspended: boolean;
};
type WriteResult<T> = { ok: true; value: T } | { ok: false; error: string };
const address = z.string().trim().toLowerCase().max(254).pipe(z.email());
const displayName = z.string().trim().max(80);

async function adminToken() {
  await requireAdminSession();
  return (await cookies()).get(ADMIN_SESSION_COOKIE)?.value;
}

// Authorize again under the same lock as the write. Concurrent moderators cannot
// delete or suspend each other and accidentally leave the system without an admin.
function writeAsAdmin<T>(
  token: string | undefined,
  apply: (actorEmail: string) => T,
): WriteResult<T> {
  try {
    return inVendorTransaction(() => {
      const actor = findAdminLogin(vendorDatabase(), token);
      if (!actor)
        throw new UserManagementError(
          "Your session has expired. Sign in again.",
        );
      return { ok: true, value: apply(actor.email) };
    });
  } catch (error) {
    if (error instanceof UserManagementError)
      return { ok: false, error: error.message };
    throw error;
  }
}

function profileFromForm(data: FormData, allowBlankEmail: boolean) {
  const name = displayName.safeParse(data.get("name") ?? "");
  if (!name.success)
    throw new UserManagementError(
      "Use up to 80 characters for the display name.",
    );
  const email = address.safeParse(data.get("email"));
  if (!email.success && !(allowBlankEmail && data.get("email") === ""))
    throw new UserManagementError("Enter a valid email address.");
  return { name: name.data, email: email.data ?? "" };
}

export async function createAdminDirectoryUser(data: FormData) {
  const token = await adminToken();
  const kind = data.get("kind");
  if (!validKind(kind))
    return { ok: false as const, error: "Choose a valid account type." };
  const password = data.get("password");
  if (
    kind === "admin" &&
    (typeof password !== "string" ||
      password.length < 6 ||
      password.length > 128)
  )
    return {
      ok: false as const,
      error: "Choose a password between 6 and 128 characters.",
    };
  // Deriving a password must not hold SQLite's write lock.
  const credentials =
    kind === "admin" ? await prepareAdminPassword(password) : null;
  const result = writeAsAdmin(token, () => {
    const profile = profileFromForm(data, false);
    if (kind === "vendor") {
      const business = z
        .string()
        .trim()
        .min(2)
        .max(80)
        .safeParse(data.get("businessName"));
      if (!business.success)
        throw new UserManagementError(
          "Enter a business name between 2 and 80 characters.",
        );
      return createManagedVendor({ ...profile, businessName: business.data });
    }
    if (kind === "foodie") return createManagedFoodie(profile);
    const id = insertAdminAccount(
      vendorDatabase(),
      profile.email,
      profile.name,
      credentials!,
    );
    if (!id)
      throw new UserManagementError(
        "An administrator with this email already exists.",
      );
    return id;
  });
  return result.ok ? { ok: true as const, id: result.value, kind } : result;
}

async function changeDirectoryUser(
  data: FormData,
  apply: (target: Target) => void,
) {
  const token = await adminToken();
  const result = writeAsAdmin(token, (actorEmail) => {
    const id = data.get("id");
    const kind = data.get("kind");
    const version = data.get("version");
    if (
      typeof id !== "string" ||
      !/^[a-f0-9]{32}$/.test(id) ||
      !validKind(kind) ||
      typeof version !== "string" ||
      !/^\d+$/.test(version) ||
      !Number.isSafeInteger(Number(version))
    )
      throw new UserManagementError(
        "Invalid account update. Refresh and try again.",
      );
    const db = vendorDatabase();
    const user =
      kind === "admin"
        ? db
            .prepare(
              "SELECT name, email, suspended, access_version FROM admin_accounts WHERE id = ?",
            )
            .get(id)
        : db
            .prepare(
              "SELECT name, email, suspended, access_version FROM marketplace_accounts WHERE id = ? AND kind = ?",
            )
            .get(id, kind);
    if (!user) throw new UserManagementError("This account no longer exists.");
    if (kind === "admin" && user.email === actorEmail)
      throw new UserManagementError(
        "Manage your own administrator profile in Account settings.",
      );
    if (Number(user.access_version) !== Number(version))
      throw new UserManagementError(
        "This account has changed. Refresh and try again.",
      );
    apply({
      id,
      kind,
      name: String(user.name),
      email: String(user.email),
      suspended: Boolean(user.suspended),
    });
  });
  return result.ok ? { ok: true as const } : result;
}

export function editAdminDirectoryUser(data: FormData) {
  return changeDirectoryUser(data, ({ id, kind, name, email }) => {
    const profile = profileFromForm(data, kind === "vendor" && email === "");
    if (profile.name === name && profile.email === email) return;
    if (kind === "vendor") return updateManagedVendor(id, profile);
    if (kind === "foodie") return updateManagedFoodie(id, profile);
    const db = vendorDatabase();
    if (email !== profile.email) {
      if (
        db
          .prepare("SELECT 1 FROM admin_accounts WHERE email = ?")
          .get(profile.email)
      )
        throw new UserManagementError(
          "An administrator with this email already exists.",
        );
      db.prepare("DELETE FROM admin_sessions WHERE email = ?").run(email);
    }
    db.prepare(
      "UPDATE admin_accounts SET name = ?, email = ?, access_version = access_version + 1 WHERE id = ?",
    ).run(profile.name, profile.email, id);
  });
}

export function deleteAdminDirectoryUser(data: FormData) {
  return changeDirectoryUser(data, ({ id, kind }) => {
    if (kind === "vendor") return deleteManagedVendor(id);
    if (kind === "foodie") return deleteManagedFoodie(id);
    vendorDatabase().prepare("DELETE FROM admin_accounts WHERE id = ?").run(id);
  });
}

export function setAdminUserAccess(data: FormData) {
  return changeDirectoryUser(data, ({ id, kind, email, suspended }) => {
    const status = data.get("status");
    if (status !== "active" && status !== "suspended")
      throw new UserManagementError("Choose a valid account status.");
    const suspend = status === "suspended";
    if (suspended === suspend)
      throw new UserManagementError(
        "Account access has changed. Refresh to see its current status.",
      );
    const db = vendorDatabase();
    if (kind === "admin") {
      db.prepare(
        "UPDATE admin_accounts SET suspended = ?, access_version = access_version + 1 WHERE id = ?",
      ).run(Number(suspend), id);
      if (suspend)
        db.prepare("DELETE FROM admin_sessions WHERE email = ?").run(email);
    } else {
      db.prepare(
        "UPDATE marketplace_accounts SET suspended = ?, access_version = access_version + 1 WHERE id = ? AND kind = ?",
      ).run(Number(suspend), id, kind);
    }
  });
}
