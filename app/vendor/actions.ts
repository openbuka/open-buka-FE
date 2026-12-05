"use server";

import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  VENDOR_ROLES,
  VENDOR_TYPES,
  type VendorAuthState,
} from "@/lib/vendor-auth-types";
import {
  advanceVendorOrder,
  cancelVendorCode,
  createVendorOrder,
  deleteVendorAccount,
  issueVendorCode,
  lookupVendorSession,
  revokeVendorSession,
  selectVendorWorkspace,
  setVendorDefaultWorkspace,
  setVendorAvailability,
  verifyVendorCode as verifyIdentityCode,
} from "@/lib/vendor-identity";
import {
  CHALLENGE_COOKIE,
  STOREFRONT_OWNER_COOKIE,
  revalidateVendorWorkspace,
  SESSION_COOKIE,
  vendorCookieOptions,
} from "@/lib/vendor-session";
import type { SettingsActionResult } from "@/lib/vendor-settings";
import { vendorHomePath } from "@/lib/vendor-navigation";

function field(data: FormData, key: string) {
  const value = data.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function isKey<T extends object>(
  object: T,
  value: string,
): value is Extract<keyof T, string> {
  return Object.hasOwn(object, value);
}

export async function requestVendorCode(
  _previous: VendorAuthState,
  data: FormData,
): Promise<VendorAuthState> {
  const email = field(data, "email").toLowerCase();
  const purpose = field(data, "purpose");
  if (email.length > 254 || !z.email().safeParse(email).success) {
    return { fieldErrors: { email: "Enter a valid email address." } };
  }
  let challenge: Awaited<ReturnType<typeof issueVendorCode>>;
  if (purpose === "sign-in") {
    challenge = await issueVendorCode({ email, purpose });
  } else if (purpose === "register") {
    const vendorType = field(data, "vendorType");
    const role = field(data, "role");
    const businessName = field(data, "businessName");
    if (!isKey(VENDOR_TYPES, vendorType) || !isKey(VENDOR_ROLES, role)) {
      return { error: "Go back and choose your vendor type and role." };
    }
    if (businessName.length < 2 || businessName.length > 80) {
      return {
        fieldErrors: {
          businessName: "Enter a business name between 2 and 80 characters.",
        },
      };
    }
    challenge = await issueVendorCode({
      email,
      purpose,
      vendorType,
      role,
      businessName,
    });
  } else {
    return { error: "Choose sign in or register a business to continue." };
  }
  if (!challenge.ok) {
    if (challenge.reason === "email")
      return {
        fieldErrors: {
          email: "Use the work email linked to your vendor account.",
        },
      };
    if (challenge.reason === "unavailable")
      return { error: "Email sign-in is unavailable. Please try again later." };
    if (challenge.reason === "throttled")
      return { error: "Please wait before requesting another code." };
    return { error: "Check your details and try again." };
  }
  const jar = await cookies();
  cancelVendorCode(jar.get(CHALLENGE_COOKIE)?.value);
  jar.set(CHALLENGE_COOKIE, challenge.challengeId, {
    ...vendorCookieOptions,
    expires: challenge.expiresAt,
  });
  return {
    challengeId: challenge.challengeId,
    delivery: challenge.delivery,
    resendAt: Date.now() + 30_000,
  };
}

export async function verifyVendorCode(
  _previous: VendorAuthState,
  data: FormData,
): Promise<VendorAuthState> {
  const jar = await cookies();
  const challengeId = field(data, "challengeId");
  if (!challengeId || jar.get(CHALLENGE_COOKIE)?.value !== challengeId) {
    return {
      error: "This verification has expired. Request a fresh code to continue.",
    };
  }
  const code = field(data, "code");
  if (!/^\d{6}$/.test(code))
    return { fieldErrors: { code: "Enter all six digits." } };
  const verified = await verifyIdentityCode({
    challengeId,
    code,
    currentToken: jar.get(SESSION_COOKIE)?.value,
    storefrontKey: jar.get(STOREFRONT_OWNER_COOKIE)?.value,
  });
  if (!verified.ok) {
    if (verified.reason === "unavailable")
      return { error: "Email sign-in is unavailable. Please try again later." };
    if (verified.reason === "throttled")
      return { error: "Too many attempts. Request a fresh code to continue." };
    if (verified.reason === "suspended")
      return {
        error: "This vendor account is suspended. Contact OpenBuka for help.",
      };
    if (verified.reason === "no-access")
      return { error: "No vendor workspace is available for this account." };
    return {
      fieldErrors: { code: "Check the code or request a fresh one." },
    };
  }
  if (verified.storefrontKey)
    jar.set(STOREFRONT_OWNER_COOKIE, verified.storefrontKey, {
      ...vendorCookieOptions,
      maxAge: 31536000,
    });
  jar.set(SESSION_COOKIE, verified.token, {
    ...vendorCookieOptions,
    expires: verified.expiresAt,
  });
  jar.set(CHALLENGE_COOKIE, "", { ...vendorCookieOptions, maxAge: 0 });
  redirect(vendorHomePath(verified.role));
}

async function chooseWorkspace(workspaceId: string) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const role = selectVendorWorkspace(token, workspaceId);
  if (role) return role;
  if (!lookupVendorSession(token)) redirect("/vendor/sign-in");
  return null;
}

export async function openVendorWorkspace(data: FormData) {
  const role = await chooseWorkspace(field(data, "workspaceId"));
  if (!role) redirect("/vendor/workspaces");
  revalidateVendorWorkspace();
  redirect(vendorHomePath(role));
}

export async function switchVendorWorkspace(workspaceId: string) {
  if (!(await chooseWorkspace(workspaceId))) {
    return { error: "This workspace is no longer available to your account." };
  }
  revalidateVendorWorkspace();
  return { error: null };
}

export async function setWorkspaceDefault(workspaceId: string, pin: boolean) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (
    typeof pin !== "boolean" ||
    !setVendorDefaultWorkspace(token, workspaceId, pin)
  ) {
    return {
      error: "Your workspace has changed. Reopen the switcher and try again.",
    };
  }
  revalidateVendorWorkspace();
  return { error: null };
}

export async function setOutletAvailabilityAction(data: FormData) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const vendor = lookupVendorSession(token);
  if (!vendor) redirect("/vendor/sign-in");
  const open = field(data, "open");
  if (
    vendor.selectedWorkspaceId === field(data, "workspaceId") &&
    (open === "true" || open === "false")
  ) {
    setVendorAvailability(token, open === "true");
  }
  revalidateVendorWorkspace();
}

type OrderActionState = {
  message?: string;
  error?: string;
  statusChanged?: boolean;
};

export async function advanceVendorOrderAction(
  _previous: OrderActionState,
  data: FormData,
): Promise<OrderActionState> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const result = advanceVendorOrder(
    token,
    field(data, "workspaceId"),
    field(data, "ref"),
    field(data, "status"),
  );
  if (!result.ok) {
    if (result.reason === "session") redirect("/vendor/sign-in");
    if (result.reason === "stale") refresh();
    const errors = {
      access: "You can’t update orders in this workspace.",
      missing: "This order is unavailable in the current outlet.",
      stale: "The order status has changed. Check its current stage.",
      completed: "This order is already completed.",
    };
    return {
      error: errors[result.reason],
      statusChanged: result.reason === "stale",
    };
  }
  revalidateVendorWorkspace();
  return {
    message: `Order ${result.ref} moved to ${result.status}.`,
    statusChanged: true,
  };
}

const newOrderSchema = z.object({
  requestId: z.uuid({ error: "Reopen the order form and try again." }),
  customer: z
    .string()
    .trim()
    .min(1, "Enter the customer’s name.")
    .max(100, "Use up to 100 characters for the customer’s name."),
  channel: z.enum(["Pickup", "Delivery", "Dine-in"], {
    error: "Choose an order type.",
  }),
  payment: z.enum(["Unpaid", "Cash", "Card", "Transfer"], {
    error: "Choose a payment option.",
  }),
  note: z.string().max(500, "Use up to 500 characters for the order note."),
  items: z
    .array(
      z.object({
        menuItemId: z.string().max(100).optional(),
        name: z
          .string()
          .trim()
          .min(1, "Enter a name for each item.")
          .max(100, "Use up to 100 characters for each item name."),
        quantity: z.coerce.number().int().positive({
          error: "Enter a positive whole quantity for every item.",
        }),
        unitPrice: z.coerce.number().int().positive({
          error: "Enter a unit price in whole naira for every item.",
        }),
      }),
    )
    .min(1, "Add at least one item to the order."),
});

export async function createVendorOrderAction(data: FormData) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const names = data.getAll("itemName");
  const menuIds = data.getAll("menuItemId");
  const quantities = data.getAll("quantity");
  const prices = data.getAll("unitPrice");
  if (
    names.length !== quantities.length ||
    names.length !== prices.length ||
    (menuIds.length && names.length !== menuIds.length)
  )
    return {
      error: "Enter a quantity and unit price for every item.",
    } as const;
  const input = newOrderSchema.safeParse({
    requestId: field(data, "requestId"),
    customer: field(data, "customer"),
    channel: field(data, "channel"),
    payment: field(data, "payment"),
    note: field(data, "note"),
    items: names.map((name, i) => ({
      name,
      menuItemId: menuIds[i] || undefined,
      quantity: quantities[i],
      unitPrice: prices[i],
    })),
  });
  if (!input.success) return { error: input.error.issues[0].message } as const;
  const { requestId, customer, channel, payment, note } = input.data;
  const items = input.data.items.map(
    ({ menuItemId, name, quantity, unitPrice }) => ({
      menuItemId,
      name,
      quantity,
      lineTotal: quantity * unitPrice,
    }),
  );
  if (
    !Number.isSafeInteger(items.reduce((sum, item) => sum + item.lineTotal, 0))
  )
    return {
      error: "The total is too large. Check the item quantities and prices.",
    } as const;

  const result = createVendorOrder(
    token,
    field(data, "workspaceId"),
    requestId,
    {
      customer,
      channel,
      items,
      note: note || undefined,
      payment:
        payment === "Unpaid"
          ? { paid: false }
          : { paid: true, method: payment },
    },
  );
  if ("ref" in result) revalidateVendorWorkspace();
  else refresh();
  return result;
}

function clearVendorAccess(jar: Awaited<ReturnType<typeof cookies>>) {
  cancelVendorCode(jar.get(CHALLENGE_COOKIE)?.value);
  for (const name of [SESSION_COOKIE, CHALLENGE_COOKIE]) {
    jar.set(name, "", { ...vendorCookieOptions, maxAge: 0 });
  }
}

export async function signOutVendor() {
  const jar = await cookies();
  revokeVendorSession(jar.get(SESSION_COOKIE)?.value);
  clearVendorAccess(jar);
  redirect("/vendor/sign-in");
}

export async function deleteVendorAccountAction(
  data: FormData,
): Promise<SettingsActionResult> {
  const jar = await cookies();
  const confirmation = data.get("confirmation");
  const result = deleteVendorAccount(
    jar.get(SESSION_COOKIE)?.value,
    field(data, "workspaceId"),
    typeof confirmation === "string" ? confirmation : "",
  );
  if (!result.ok) return result;
  clearVendorAccess(jar);
  jar.set(STOREFRONT_OWNER_COOKIE, "", { ...vendorCookieOptions, maxAge: 0 });
  redirect("/vendor/sign-in?account=deleted");
}
