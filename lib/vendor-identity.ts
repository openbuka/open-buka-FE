import "server-only";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import * as listings from "./storefront-repository";
import {
  weekdays,
  withinOpeningHours,
  type PublicStorefront,
  type StorefrontSettings,
} from "./vendor-storefront";
import type { SettingsActionResult, VendorSettings } from "./vendor-settings";
import {
  getPreviewStoreReviews,
  type VendorStoreReview,
} from "./vendor-reviews";
import { buildAnalyticsDays, type AnalyticsDay } from "@/lib/vendor-analytics";
import {
  canManageMenu,
  canOperateMenu,
  getPreviewMenu,
  menuAvailability,
  menuItemKey,
  type MenuActionResult,
  type MenuItemDetails,
  type VendorMenuItem,
} from "@/lib/vendor-menu";
import {
  getPreviewWorkspaces,
  PREVIEW_CODE,
  PREVIEW_EMAIL,
  VENDOR_ROLES,
  VENDOR_TYPES,
  type TeamActionResult,
  type VendorRole,
  type VendorTeamMember,
  type VendorType,
  type VendorWorkspace,
} from "@/lib/vendor-auth-types";
import {
  canAdvanceVendorOrder,
  canCreateVendorOrder,
  getPreviewOrders,
  getVendorOrderDate,
  nextVendorOrderStatus,
  type VendorOrder,
  type VendorOrderItem,
  type VendorOrderPayment,
} from "@/lib/vendor-orders";

// A disposable preview adapter. The work email and code identify only sample
// data. Real authentication and membership checks belong to the vendor API.
export type VendorIdentity = {
  id: string;
  displayName: string | null;
  email: string;
  settings: VendorSettings;
  businessName: string;
  authPurpose: "register" | "sign-in";
  vendorType: VendorType;
  isNewBusiness: boolean;
  requestedRole: VendorRole;
  role: VendorRole;
  outletName: string;
  outletOpen: boolean;
  orders: VendorOrder[];
  menuItems: VendorMenuItem[];
  analyticsDays: AnalyticsDay[];
  reviews: VendorStoreReview[];
  teamMembers: VendorTeamMember[];
  workspaces: VendorWorkspace[];
  preferredWorkspaceId: string | null;
  selectedWorkspaceId: string | null;
};

type Registration = {
  purpose: "register";
  vendorType: VendorType;
  businessName: string;
};
type CodeRequest = { email: string } & (
  { purpose: "sign-in" } | (Registration & { role: VendorRole })
);
type Challenge = {
  attemptsLeft: number;
  expires: number;
} & ({ purpose: "sign-in" } | (Registration & { requestedRole: VendorRole }));
type Session = {
  vendorId: string;
  storefrontKey?: string;
  authPurpose?: VendorIdentity["authPurpose"];
  vendorType: VendorType;
  requestedRole: VendorRole;
  isNewBusiness: boolean;
  // Businesses added to the original preview each have their own vendor type.
  registeredOutlets?: Map<string, VendorType>;
  workspaces: VendorWorkspace[];
  selectedWorkspaceId: string | null;
  openOutlets: Set<string>;
  ordersByOutlet?: Map<string, VendorOrder[]>;
  menusByOutlet?: Map<string, VendorMenuItem[]>;
  teamsByOutlet?: Map<string, VendorTeamMember[]>;
  createdOrderRefs?: Map<string, string>;
  accountSettings?: AccountSettingsState;
  expires: number;
};
type AccountSettingsState = {
  values: VendorSettings;
  password?: { salt: Buffer; hash: Buffer };
};
type PreviewStore = {
  challenges: Map<string, Challenge>;
  sessions: Map<string, Session>;
};

// Route modules can reload independently during development. A process-local
// store keeps a running preview intact across those reloads.
const runtime = globalThis as typeof globalThis & {
  openBukaVendorPreview?: PreviewStore;
};
const store = (runtime.openBukaVendorPreview ??= {
  challenges: new Map<string, Challenge>(),
  sessions: new Map<string, Session>(),
});
const codeLifetime = 10 * 60 * 1000;
const sessionLifetime = 7 * 24 * 60 * 60 * 1000;
const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");

function issueToken<T extends { expires: number }>(
  entries: Map<string, T>,
  entry: T,
) {
  const now = Date.now();
  for (const [key, value] of entries) {
    if (value.expires <= now) entries.delete(key);
  }
  // Keep memory bounded if many visitors leave previews unfinished.
  if (entries.size >= 4096) {
    const oldest = entries.keys().next().value;
    if (oldest !== undefined) entries.delete(oldest);
  }
  const token = randomBytes(32).toString("base64url");
  entries.set(digest(token), entry);
  return token;
}

function current<T extends { expires: number }>(
  entries: Map<string, T>,
  token: string | undefined,
) {
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return;
  const key = digest(token);
  const entry = entries.get(key);
  if (entry && entry.expires <= Date.now()) {
    entries.delete(key);
    return;
  }
  return entry;
}

export function issueVendorCode(input: CodeRequest) {
  if (input.email.trim().toLowerCase() !== PREVIEW_EMAIL) {
    return { ok: false, reason: "invalid" } as const;
  }
  const expires = Date.now() + codeLifetime;
  const validity = { expires, attemptsLeft: 5 };
  let challenge: Challenge;
  if (input.purpose === "register") {
    const businessName = input.businessName?.trim() ?? "";
    if (
      !Object.hasOwn(VENDOR_TYPES, input.vendorType) ||
      !Object.hasOwn(VENDOR_ROLES, input.role) ||
      businessName.length < 2 ||
      businessName.length > 80
    )
      return { ok: false, reason: "invalid" } as const;
    challenge = {
      ...validity,
      purpose: "register",
      requestedRole: input.role,
      vendorType: input.vendorType,
      businessName,
    };
  } else if (input.purpose === "sign-in") {
    challenge = { ...validity, purpose: "sign-in" };
  } else {
    return { ok: false, reason: "invalid" } as const;
  }
  const challengeId = issueToken(store.challenges, challenge);
  return { ok: true, challengeId, expiresAt: new Date(expires) } as const;
}

export function cancelVendorCode(challengeId: string | undefined) {
  if (challengeId) store.challenges.delete(digest(challengeId));
}

export function verifyVendorCode({
  challengeId,
  code,
  currentToken,
  storefrontKey,
}: {
  challengeId: string;
  code: string;
  currentToken?: string;
  storefrontKey?: string;
}) {
  const challenge = current(store.challenges, challengeId);
  if (!challenge) return { ok: false, reason: "invalid" } as const;
  if (code !== PREVIEW_CODE) {
    challenge.attemptsLeft--;
    if (challenge.attemptsLeft === 0) {
      cancelVendorCode(challengeId);
      return { ok: false, reason: "throttled" } as const;
    }
    return { ok: false, reason: "invalid" } as const;
  }
  const registering = challenge.purpose === "register";
  const vendorType = registering ? challenge.vendorType : "restaurant";
  const existing = registering
    ? current(store.sessions, currentToken)
    : undefined;
  // Every preview visitor shares an email. Restore only this browser’s saved kitchens after OTP.
  const retainedKey =
    storefrontKey && /^[A-Za-z0-9_-]{43}$/.test(storefrontKey)
      ? storefrontKey
      : undefined;
  const ownerKey =
    existing?.storefrontKey ??
    retainedKey ??
    randomBytes(32).toString("base64url");
  const restored = listings.storefrontsForOwner(digest(ownerKey));
  const registeredOutlets = new Map(existing?.registeredOutlets);
  for (const saved of restored) {
    if (saved.workspace.id.endsWith("-main"))
      registeredOutlets.set(saved.workspace.id, saved.vendorType);
  }
  const restoredId = restored.find((row) => row.vendorId)?.vendorId;
  let workspaces: VendorWorkspace[];
  if (registering) {
    const newWorkspace: VendorWorkspace = {
      id: `${randomUUID()}-main`,
      businessName: challenge.businessName,
      outletName: "Main outlet",
      role: challenge.requestedRole,
    };
    registeredOutlets.set(newWorkspace.id, vendorType);
    workspaces = [
      newWorkspace,
      ...(existing?.workspaces ?? restored.map((row) => row.workspace)),
    ];
  } else {
    workspaces = [
      ...restored
        .filter((row) => registeredOutlets.has(row.workspace.id))
        .map((row) => row.workspace),
      ...(!restoredId || restoredId === "preview-restaurant"
        ? getPreviewWorkspaces(vendorType)
        : []),
    ];
  }
  if (!workspaces.length) {
    cancelVendorCode(challengeId);
    return { ok: false, reason: "no-access" } as const;
  }
  const expires = Date.now() + sessionLifetime;
  const session: Session = {
    storefrontKey: ownerKey,
    vendorId:
      existing?.vendorId ??
      restoredId ??
      (registering ? randomUUID() : `preview-${vendorType}`),
    authPurpose: challenge.purpose,
    vendorType: existing?.vendorType ?? vendorType,
    requestedRole: registering ? challenge.requestedRole : workspaces[0].role,
    isNewBusiness: existing?.isNewBusiness ?? registering,
    registeredOutlets,
    workspaces,
    selectedWorkspaceId: null,
    ordersByOutlet: existing?.ordersByOutlet,
    menusByOutlet: existing?.menusByOutlet,
    teamsByOutlet: existing?.teamsByOutlet,
    createdOrderRefs: existing?.createdOrderRefs,
    accountSettings: existing?.accountSettings,
    openOutlets: existing
      ? new Set(existing.openOutlets)
      : new Set(registering ? [] : workspaces.map(({ id }) => id)),
    expires,
  };
  if (registering) {
    const workspace = workspaces[0];
    listings.inStorefrontTransaction(() => {
      const draft = newStorefrontData(session, workspace);
      listings.saveStorefront(digest(ownerKey), draft, () => ({
        menu: [],
        orders: [],
        receipts: new Map(),
      }));
      listings.recordVendorRegistration(draft.settings.slug);
    });
  }
  const token = issueToken(store.sessions, session);
  cancelVendorCode(challengeId);
  revokeVendorSession(currentToken);
  return {
    ok: true,
    token,
    storefrontKey: ownerKey,
    expiresAt: new Date(expires),
  } as const;
}

function accountSettings(session: Session): AccountSettingsState {
  const preview = session.vendorId === "preview-restaurant";
  const settings: AccountSettingsState = (session.accountSettings ??= {
    values: {
      accountId: preview ? "OB-V0001" : "OB-" + session.vendorId.toUpperCase(),
      profile: {
        firstName: preview ? "Amina" : "",
        lastName: "",
        email: PREVIEW_EMAIL,
        phone: "",
        gender: "",
        taxId: "",
        taxCountry: "Nigeria",
        address: "",
      },
      profileVersion: 1,
      photo: null,
      useDefaultAvatar: preview,
      photoVersion: 1,
      hasPassword: false,
      notifications: {
        newOrders: true,
        preparingOrders: true,
        readyOrders: true,
        notificationSound: false,
      },
      notificationsVersion: 1,
      verification: null,
    },
  });
  settings.values.notifications.notificationSound ??= false;
  // This returning demo identity has a historical approval. A saved submission
  // from an earlier preview keeps its original, pending state.
  if (preview && !settings.values.verification) {
    settings.values.verification = {
      status: "verified",
      legalName: "Amina Musa",
      documentType: "National ID",
      submittedAt: "2026-09-01T09:00:00.000Z",
      reference: "KYC-DEMO-0001",
    };
  }
  return settings;
}

// Mutations derive the account from the live HTTP-only session. The secret is
// confined to server state; only the settings values cross the RSC boundary.
export function getVendorSettingsState(token: string | undefined) {
  const session = current(store.sessions, token);
  if (!session?.selectedWorkspaceId) return;
  return accountSettings(session);
}

export function getVendorApplicationReview(
  token: string | undefined,
  workspaceId: string,
) {
  const session = current(store.sessions, token);
  if (
    !session ||
    session.selectedWorkspaceId !== workspaceId ||
    !workspaceId.endsWith("-main")
  )
    return null;
  const workspace = session.workspaces.find((w) => w.id === workspaceId);
  return workspace
    ? listings.readVendorApplicationReview(outletSlug(session, workspace))
    : null;
}

export function lookupVendorSession(
  token: string | undefined,
): VendorIdentity | null {
  const session = current(store.sessions, token);
  if (!session) return null;
  const workspace =
    session.workspaces.find(({ id }) => id === session.selectedWorkspaceId) ??
    session.workspaces[0];
  const registeredType = session.registeredOutlets?.get(workspace.id);
  const settings = accountSettings(session).values;
  const canReport =
    workspace.role === "management" || workspace.role === "finance";
  const outletOrders =
    session.selectedWorkspaceId === workspace.id &&
    (canReport || canViewOrders(workspace))
      ? ordersForOutlet(session, workspace.id)
      : [];
  return {
    id: session.vendorId,
    displayName: settings.profile.firstName || null,
    email: PREVIEW_EMAIL,
    settings: structuredClone(settings),
    businessName: workspace.businessName,
    authPurpose:
      session.authPurpose ??
      (session.isNewBusiness || session.registeredOutlets?.size
        ? "register"
        : "sign-in"),
    vendorType: registeredType ?? session.vendorType,
    isNewBusiness: registeredType !== undefined || session.isNewBusiness,
    requestedRole: session.requestedRole,
    role: workspace.role,
    outletName: workspace.outletName,
    outletOpen:
      listings.readStorefront(outletSlug(session, workspace))?.accepting ??
      session.openOutlets.has(workspace.id),
    orders: canViewOrders(workspace)
      ? outletOrders.map((order) => ({ ...order }))
      : [],
    menuItems:
      session.selectedWorkspaceId === workspace.id
        ? menuForRole(session, workspace)
        : [],
    analyticsDays: canReport
      ? buildAnalyticsDays(
          outletOrders,
          getVendorOrderDate({ placedAt: new Date().toISOString() }, ""),
        )
      : [],
    reviews:
      session.selectedWorkspaceId === workspace.id
        ? getPreviewStoreReviews(workspace.id)
        : [],
    teamMembers:
      session.selectedWorkspaceId === workspace.id &&
      workspace.role === "management"
        ? teamForOutlet(session, workspace).map((member) => ({ ...member }))
        : [],
    workspaces: session.workspaces.map((item) => ({ ...item })),
    preferredWorkspaceId:
      session.workspaces.find(({ role }) => role === session.requestedRole)
        ?.id ?? null,
    selectedWorkspaceId: session.selectedWorkspaceId,
  };
}

export function selectVendorWorkspace(
  token: string | undefined,
  workspaceId: string,
) {
  const session = current(store.sessions, token);
  const workspace = session?.workspaces.find(({ id }) => id === workspaceId);
  if (!session || !workspace) return null;
  session.selectedWorkspaceId = workspaceId;
  return workspace.role;
}

export function setVendorAvailability(
  token: string | undefined,
  open: boolean,
) {
  const session = current(store.sessions, token);
  if (!session) return false;
  const workspace = session.workspaces.find(
    ({ id }) => id === session.selectedWorkspaceId,
  );
  if (workspace?.role !== "management") return false;
  listings.inStorefrontTransaction(() => {
    const listing = listings.readStorefront(outletSlug(session, workspace));
    if (listing) listings.updateStorefront({ ...listing, accepting: open });
  });
  if (open) session.openOutlets.add(workspace.id);
  else session.openOutlets.delete(workspace.id);
  return true;
}

function canViewOrders(workspace: VendorWorkspace) {
  return (
    canCreateVendorOrder(workspace.role) ||
    workspace.role === "waiter" ||
    workspace.role === "kitchen"
  );
}

function localOrders(session: Session, workspaceId: string) {
  const queues = (session.ordersByOutlet ??= new Map<string, VendorOrder[]>());
  const orders = getPreviewOrders(workspaceId, queues.get(workspaceId));
  queues.set(workspaceId, orders);
  return orders;
}

function localMenu(session: Session, workspaceId: string) {
  const menus = (session.menusByOutlet ??= new Map<string, VendorMenuItem[]>());
  let items = menus.get(workspaceId);
  if (!items) {
    items = getPreviewMenu(workspaceId);
    menus.set(workspaceId, items);
  }
  return items;
}

function outletSlug(session: Session, workspace: VendorWorkspace) {
  session.storefrontKey ??= randomBytes(32).toString("base64url");
  const name = (workspace.businessName + "-" + workspace.outletName)
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 55)
    .replace(/^-+|-+$/g, "");
  return (
    "kitchen-" +
    (name || "outlet") +
    "-" +
    digest(session.storefrontKey + "/" + workspace.id).slice(0, 16)
  );
}

function ordersForOutlet(session: Session, workspaceId: string) {
  const workspace = session.workspaces.find((w) => w.id === workspaceId)!;
  return (
    listings.readOrders(outletSlug(session, workspace)) ??
    localOrders(session, workspaceId)
  );
}

function menuForOutlet(session: Session, workspaceId: string) {
  const workspace = session.workspaces.find((w) => w.id === workspaceId)!;
  return (
    listings.readMenu(outletSlug(session, workspace)) ??
    localMenu(session, workspaceId)
  );
}

function localInventory(
  session: Session,
  workspaceId: string,
): listings.OutletInventory {
  return {
    menu: localMenu(session, workspaceId),
    orders: localOrders(session, workspaceId),
    receipts: (session.createdOrderRefs ??= new Map<string, string>()),
  };
}

function editOutletInventory<T extends object>(
  session: Session,
  workspace: VendorWorkspace,
  change: (inventory: listings.OutletInventory) => T,
): T {
  return listings.inStorefrontTransaction(() => {
    const slug = outletSlug(session, workspace);
    const saved = listings.readInventory(slug);
    const inventory = saved ?? localInventory(session, workspace.id);
    const result = change(inventory);
    if (!("error" in result) && !("reason" in result)) {
      if (saved) listings.writeInventory(slug, inventory);
      else
        listings.saveStorefront(
          digest(session.storefrontKey!),
          newStorefrontData(session, workspace),
          () => inventory,
        );
    }
    return result;
  });
}

function menuForRole(
  session: Session,
  workspace: VendorWorkspace,
): VendorMenuItem[] {
  if (canOperateMenu(workspace.role)) {
    return menuForOutlet(session, workspace.id).map((item) => ({ ...item }));
  }
  if (workspace.role !== "order-desk") return [];
  return menuForOutlet(session, workspace.id)
    .filter((item) => menuAvailability(item) === "Available")
    .map((item) => ({ ...item, prepNotes: "", ingredients: "" }));
}

type DishTarget = { itemId: string; version: number };
export type MenuChange =
  | { kind: "add"; details: MenuItemDetails }
  | ({ kind: "edit"; details: MenuItemDetails } & DishTarget)
  | ({ kind: "pause" | "resume" | "archive" | "restore" } & DishTarget)
  | ({ kind: "restock"; quantity: number } & DishTarget)
  | ({ kind: "set-stock"; portions: number | null } & DishTarget);

export function changeVendorMenu(
  token: string | undefined,
  workspaceId: string,
  change: MenuChange,
): MenuActionResult {
  const session = current(store.sessions, token);
  if (!session)
    return { ok: false, error: "Your session expired. Sign in again." };
  const workspace = session.workspaces.find(({ id }) => id === workspaceId);
  const isCatalogueChange = ["add", "edit", "archive", "restore"].includes(
    change.kind,
  );
  if (
    !workspace ||
    workspaceId !== session.selectedWorkspaceId ||
    !canOperateMenu(workspace.role) ||
    (isCatalogueChange && !canManageMenu(workspace.role))
  ) {
    return {
      ok: false,
      error:
        "You don’t have access to make this menu change at the selected outlet.",
    };
  }
  return editOutletInventory(session, workspace, (inventory) =>
    applyMenuChange(inventory.menu, change),
  );
}

function applyMenuChange(
  items: VendorMenuItem[],
  change: MenuChange,
): MenuActionResult {
  const item =
    change.kind === "add"
      ? undefined
      : items.find(({ id }) => id === change.itemId);
  if (change.kind !== "add" && (!item || item.version !== change.version)) {
    return {
      ok: false,
      error: "This dish has changed. Reopen it to use the latest details.",
    };
  }
  if (item && (change.kind === "restore") !== (item.status === "archived")) {
    return {
      ok: false,
      error: "Check the current availability of this dish and try again.",
    };
  }
  if (change.kind === "add" || change.kind === "edit") {
    const name = menuItemKey(change.details.name);
    if (
      items.some(
        (other) => other.id !== item?.id && menuItemKey(other.name) === name,
      )
    ) {
      const error = "A dish with this name already exists in this outlet.";
      return { ok: false, error, fieldErrors: { name: error } };
    }
    if (item) {
      Object.assign(item, change.details, { version: item.version + 1 });
      return { ok: true, itemId: item.id };
    }
    const id = randomUUID();
    items.push({ ...change.details, id, version: 1 });
    return { ok: true, itemId: id };
  }
  if (!item) return { ok: false, error: "This dish is no longer on the menu." };
  switch (change.kind) {
    case "pause":
      item.status = "paused";
      break;
    case "resume":
      item.status = "available";
      break;
    case "archive":
      item.status = "archived";
      break;
    case "restore":
      item.status = "paused";
      break;
    case "set-stock":
      item.portions = change.portions;
      break;
    case "restock": {
      const next = (item.portions ?? 0) + change.quantity;
      if (next > 99_999) {
        const error =
          "This would exceed 99,999 portions. Check the quantity to add.";
        return { ok: false, error, fieldErrors: { portions: error } };
      }
      item.portions = next;
      break;
    }
  }
  item.version++;
  return { ok: true, itemId: item.id };
}

function teamForOutlet(session: Session, workspace: VendorWorkspace) {
  const teams = (session.teamsByOutlet ??= new Map<
    string,
    VendorTeamMember[]
  >());
  let team = teams.get(workspace.id);
  if (!team) {
    team = [
      {
        id: session.vendorId,
        name:
          session.vendorId === "preview-restaurant"
            ? "Amina"
            : "Workspace manager",
        email: PREVIEW_EMAIL,
        role: workspace.role,
        isCurrentUser: true,
        version: 1,
      },
    ];
    teams.set(workspace.id, team);
  }
  const self = team.find((member) => member.isCurrentUser);
  if (self) {
    const { firstName, lastName } = accountSettings(session).values.profile;
    self.name =
      [firstName, lastName].filter(Boolean).join(" ") || "Workspace manager";
  }
  return team;
}

type MemberDetails = Pick<VendorTeamMember, "name" | "email" | "role">;
export type TeamMemberChange =
  | { kind: "add"; details: MemberDetails }
  | { kind: "edit"; memberId: string; version: number; details: MemberDetails }
  | { kind: "remove"; memberId: string; version: number };

export function changeVendorTeam(
  token: string | undefined,
  workspaceId: string,
  change: TeamMemberChange,
): TeamActionResult {
  const session = current(store.sessions, token);
  if (!session)
    return { ok: false, error: "Your session expired. Sign in again." };
  const workspace = session.workspaces.find(({ id }) => id === workspaceId);
  if (
    session.selectedWorkspaceId !== workspaceId ||
    workspace?.role !== "management"
  ) {
    return {
      ok: false,
      error: "You need management access to this outlet to manage its team.",
    };
  }
  const team = teamForOutlet(session, workspace);
  let member: VendorTeamMember | undefined;
  if (change.kind !== "add") {
    const index = team.findIndex(({ id }) => id === change.memberId);
    member = team[index];
    if (!member)
      return {
        ok: false,
        error: "This member is no longer on this outlet’s team.",
      };
    if (member.isCurrentUser)
      return {
        ok: false,
        error: "Your own management membership is protected.",
      };
    if (member.version !== change.version)
      return {
        ok: false,
        error:
          "This member was updated. Reopen their details to see the latest changes.",
      };
    if (change.kind === "remove") {
      team.splice(index, 1);
      return { ok: true, memberId: member.id };
    }
  }

  const { name, email, role } = change.details;
  const normalizedEmail = email.trim().toLowerCase();
  if (
    team.some(
      (person) => person.id !== member?.id && person.email === normalizedEmail,
    )
  ) {
    const error = "A member with this email already belongs to this outlet.";
    return { ok: false, error, fieldErrors: { email: error } };
  }
  if (member) {
    Object.assign(member, {
      name,
      role,
      email: normalizedEmail,
      version: member.version + 1,
    });
    return { ok: true, memberId: member.id };
  }
  const id = randomUUID();
  team.push({
    id,
    name,
    role,
    email: normalizedEmail,
    isCurrentUser: false,
    version: 1,
  });
  return { ok: true, memberId: id };
}

type OrderDetails = Pick<VendorOrder, "customer" | "channel" | "note"> & {
  items: VendorOrderItem[];
  payment: VendorOrderPayment;
};
export function createVendorOrder(
  token: string | undefined,
  workspaceId: string,
  requestId: string,
  details: OrderDetails,
): { ref: string } | { error: string } {
  const session = current(store.sessions, token);
  if (!session)
    return { error: "Your session expired. Sign in again." } as const;
  const workspace = session.workspaces.find(({ id }) => id === workspaceId);
  if (
    !workspace ||
    session.selectedWorkspaceId !== workspaceId ||
    !canCreateVendorOrder(workspace.role)
  ) {
    return { error: "You can’t create orders in this workspace." } as const;
  }

  return editOutletInventory(session, workspace, (inventory) =>
    recordOrder(inventory, workspaceId + "/" + requestId, details),
  );
}

function recordOrder(
  { menu, orders, receipts }: listings.OutletInventory,
  key: string,
  details: OrderDetails,
): { ref: string } | { error: string } {
  const existing = receipts.get(key);
  if (existing) return { ref: existing } as const;

  const reserved = new Map<VendorMenuItem, number>();
  const items: VendorOrderItem[] = [];
  for (const line of details.items) {
    const menuItem = line.menuItemId
      ? menu.find(({ id }) => id === line.menuItemId)
      : menu.find(({ name }) => menuItemKey(name) === menuItemKey(line.name));
    if (!menuItem && line.menuItemId) {
      return {
        error:
          "This dish is no longer on this outlet’s menu. Pick another item.",
      } as const;
    }
    if (!menuItem) {
      items.push({
        name: line.name,
        quantity: line.quantity,
        lineTotal: line.lineTotal,
      });
      continue;
    }
    if (menuAvailability(menuItem) !== "Available") {
      return {
        error: menuItem.name + " is unavailable. Choose another dish.",
      } as const;
    }
    const lineTotal = menuItem.price * line.quantity;
    if (
      lineTotal !== line.lineTotal ||
      menuItemKey(line.name) !== menuItemKey(menuItem.name)
    ) {
      return {
        error:
          "The menu details have changed. Select " +
          menuItem.name +
          " again to confirm its current price.",
      } as const;
    }
    const quantity = (reserved.get(menuItem) ?? 0) + line.quantity;
    if (menuItem.portions !== null && quantity > menuItem.portions) {
      return {
        error:
          menuItem.name +
          " has only " +
          menuItem.portions +
          " portions available. Reduce the quantity.",
      } as const;
    }
    reserved.set(menuItem, quantity);
    items.push({
      menuItemId: menuItem.id,
      name: menuItem.name,
      quantity: line.quantity,
      lineTotal,
    });
  }
  const placedAt = new Date().toISOString();
  const month = getVendorOrderDate({ placedAt }, "")
    .slice(2, 7)
    .replace("-", "");
  const refs = new Set(orders.map(({ ref }) => ref));
  let sequence = 10000 + orders.length;
  let ref = `OD-${month} ${sequence}`;
  while (refs.has(ref)) ref = `OD-${month} ${++sequence}`;
  const firstDish = items[0].name;
  orders.unshift({
    ...details,
    items,
    ref,
    status: "New",
    dish:
      items.length === 1
        ? firstDish
        : `${firstDish} + ${items.length - 1} more`,
    quantity: items.reduce((sum, item) => sum + item.quantity, 0),
    price: items.reduce((sum, item) => sum + item.lineTotal, 0),
    placedAt,
    wait: "0m 00s",
  });
  for (const [dish, quantity] of reserved) {
    if (dish.portions !== null) {
      dish.portions -= quantity;
      dish.version++;
    }
  }
  receipts.set(key, ref);
  return { ref } as const;
}

export function advanceVendorOrder(
  token: string | undefined,
  workspaceId: string,
  ref: string,
  expectedStatus: string,
) {
  const session = current(store.sessions, token);
  if (!session) return { ok: false, reason: "session" } as const;
  const workspace = session.workspaces.find(({ id }) => id === workspaceId);
  if (
    !workspace ||
    workspace.id !== session.selectedWorkspaceId ||
    (!canCreateVendorOrder(workspace.role) && workspace.role !== "kitchen")
  )
    return { ok: false, reason: "access" } as const;
  return editOutletInventory(session, workspace, ({ orders }) => {
    const order = orders.find((item) => item.ref === ref);
    if (!order) return { ok: false, reason: "missing" } as const;
    if (order.status !== expectedStatus)
      return { ok: false, reason: "stale" } as const;
    const next = nextVendorOrderStatus(order.status);
    if (!next) return { ok: false, reason: "completed" } as const;
    if (!canAdvanceVendorOrder(workspace.role, order.status))
      return { ok: false, reason: "access" } as const;
    order.status = next;
    return { ok: true, ref: order.ref, status: next } as const;
  });
}

export function deleteVendorAccount(
  token: string | undefined,
  workspaceId: string,
  confirmation: string,
): SettingsActionResult {
  const session = current(store.sessions, token);
  if (!session)
    return { ok: false, error: "Your session expired. Sign in to continue." };
  if (!workspaceId || workspaceId !== session.selectedWorkspaceId)
    return {
      ok: false,
      error: "Your workspace changed. Reopen Settings to review the account.",
    };
  const workspace = session.workspaces.find(({ id }) => id === workspaceId);
  if (workspace?.role !== "management")
    return {
      ok: false,
      error: "Only a manager in the current kitchen can delete the account.",
    };
  if (confirmation !== workspace.businessName) {
    const error = "Enter the business name exactly as shown.";
    return { ok: false, error, fieldErrors: { confirmation: error } };
  }

  // The session owns this preview account's profile and all workspace records.
  // Demo identity IDs are shared across visitors, so deletion is token-scoped.
  if (session.storefrontKey) {
    listings.deleteStorefronts(digest(session.storefrontKey));
    for (const [id, active] of store.sessions) {
      if (active.storefrontKey === session.storefrontKey)
        store.sessions.delete(id);
    }
  }
  revokeVendorSession(token);
  return { ok: true };
}

export function vendorStorefrontDeviceKey(token: string | undefined) {
  return current(store.sessions, token)?.storefrontKey;
}

export function revokeVendorSession(token: string | undefined) {
  if (token) store.sessions.delete(digest(token));
}

function managerOutlet(token: string | undefined) {
  const session = current(store.sessions, token);
  const workspace = session?.workspaces.find(
    (w) => w.id === session.selectedWorkspaceId,
  );
  return session && workspace?.role === "management"
    ? { session, workspace }
    : null;
}

function initialStorefront(
  session: Session,
  workspace: VendorWorkspace,
): StorefrontSettings {
  return {
    slug: outletSlug(session, workspace),
    version: 0,
    published: false,
    story: "",
    city: "",
    neighbourhood: "",
    coverPhoto: null,
    hours: weekdays.map((day) => ({
      day,
      open: "09:00",
      close: "18:00",
      closed: false,
    })),
  };
}

function newStorefrontData(
  session: Session,
  workspace: VendorWorkspace,
): listings.StorefrontData {
  return {
    vendorId: session.vendorId,
    workspace,
    vendorType:
      session.registeredOutlets?.get(workspace.id) ?? session.vendorType,
    settings: initialStorefront(session, workspace),
    accepting: session.openOutlets.has(workspace.id),
    verified:
      accountSettings(session).values.verification?.status === "verified",
  };
}

// Supply records belong to the same private outlet as its menu and orders.
export function getVendorSupplyOutlet(token: string | undefined) {
  const session = current(store.sessions, token);
  const workspace = session?.workspaces.find(
    (w) => w.id === session.selectedWorkspaceId,
  );
  if (!session || !workspace) return null;
  const slug = outletSlug(session, workspace);
  return {
    slug,
    workspace,
    ensureSaved() {
      if (!listings.readStorefront(slug)) {
        listings.saveStorefront(
          digest(session.storefrontKey!),
          newStorefrontData(session, workspace),
          () => localInventory(session, workspace.id),
        );
      }
    },
  };
}

export function getStorefrontSettings(token: string | undefined) {
  const manager = managerOutlet(token);
  if (!manager) return null;
  const { session, workspace } = manager;
  return (
    listings.readStorefront(outletSlug(session, workspace))?.settings ??
    initialStorefront(session, workspace)
  );
}

export function changeStorefront(
  token: string | undefined,
  workspaceId: string,
  version: number,
  intent: "save" | "publish" | "unpublish",
  details?: Pick<
    StorefrontSettings,
    "city" | "neighbourhood" | "pickupAddress" | "story" | "hours"
  > & { coverPhoto?: string | null },
) {
  const manager = managerOutlet(token);
  if (!manager || manager.workspace.id !== workspaceId)
    return {
      ok: false,
      error: "Your workspace has changed. Open the storefront again.",
    } as const;
  const { session, workspace } = manager;
  return listings.inStorefrontTransaction(() => {
    const original = listings.readStorefront(outletSlug(session, workspace));
    const previous =
      original?.settings ?? initialStorefront(session, workspace);
    if (previous.version !== version)
      return {
        ok: false,
        error: "The storefront has changed. Reload to use the latest details.",
      } as const;
    const settings = {
      ...previous,
      ...details,
      coverPhoto:
        details?.coverPhoto === undefined
          ? previous.coverPhoto
          : details.coverPhoto,
      version: version + 1,
      published:
        intent === "publish" || (intent === "save" && previous.published),
    };
    if (
      settings.published &&
      (!settings.city ||
        !settings.neighbourhood ||
        !menuForOutlet(session, workspace.id).some(
          (dish) => dish.status !== "archived",
        ))
    )
      return {
        ok: false,
        error:
          "Add a state, a neighbourhood and at least one menu dish before publishing.",
      } as const;
    const owner = digest(session.storefrontKey!);
    listings.saveStorefront(
      owner,
      {
        ...newStorefrontData(session, workspace),
        settings,
        accepting: original?.accepting ?? session.openOutlets.has(workspaceId),
      },
      () => localInventory(session, workspaceId),
    );
    return {
      ok: true,
      storefront: settings,
      recoveryKey: session.storefrontKey!,
    } as const;
  });
}

function publicListing({
  data,
  menu,
}: {
  data: listings.StorefrontData;
  menu: VendorMenuItem[];
}): PublicStorefront {
  const { slug, story, city, neighbourhood, hours, coverPhoto } = data.settings;
  return {
    slug,
    story,
    city,
    neighbourhood,
    pickupAddress: data.settings.pickupAddress,
    hours,
    coverPhoto,
    vendorType: data.vendorType,
    verified: data.verified,
    businessName: data.workspace.businessName,
    outletName: data.workspace.outletName,
    open: data.accepting && withinOpeningHours(hours),
    menu: menu
      .filter((d) => d.status !== "archived")
      .map((d) => ({
        id: d.id,
        name: d.name,
        category: d.category,
        description: d.description,
        price: d.price,
        photo: d.photo ?? null,
        available: menuAvailability(d) === "Available",
      })),
  };
}

export function listPublishedStorefronts() {
  return listings.readPublicListings().map(publicListing);
}

export function getPublishedStorefront(slug: string) {
  const row = listings.readPublicListings(slug)[0];
  return row ? publicListing(row) : null;
}

export function placePickupOrder(
  slug: string,
  requestId: string,
  customer: string,
  lines: { id: string; quantity: number; unitPrice: number }[],
) {
  return listings.inStorefrontTransaction(() => {
    const storefront = listings.readStorefront(slug);
    const inventory = storefront && listings.readInventory(slug);
    const key = "pickup/" + requestId;
    const existing = inventory?.receipts.get(key);
    if (existing) return { ok: true, ref: existing } as const;
    if (!storefront?.settings.published || !inventory)
      return {
        ok: false,
        error: "This kitchen is no longer taking public orders.",
      } as const;
    if (!storefront.accepting || !withinOpeningHours(storefront.settings.hours))
      return {
        ok: false,
        error: "This kitchen is closed for pickup.",
      } as const;
    const items: VendorOrderItem[] = [];
    for (const line of lines) {
      const dish = inventory.menu.find((d) => d.id === line.id);
      if (!dish || dish.price !== line.unitPrice)
        return {
          ok: false,
          error: "The menu has changed. Refresh and check the dish and price.",
        } as const;
      items.push({
        menuItemId: dish.id,
        name: dish.name,
        lineTotal: dish.price * line.quantity,
        quantity: line.quantity,
      });
    }
    const result = recordOrder(inventory, key, {
      customer,
      channel: "Pickup",
      items,
      payment: { method: "Cash", paid: false },
    });
    if ("error" in result) return { ok: false, error: result.error } as const;
    listings.writeInventory(slug, inventory);
    return { ok: true, ref: result.ref } as const;
  });
}
