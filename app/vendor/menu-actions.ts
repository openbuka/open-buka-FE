"use server";

import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import {
  changeVendorMenu,
  vendorStorefrontDeviceKey,
  type MenuChange,
} from "@/lib/vendor-identity";
import {
  canManageMenu,
  type MenuActionResult,
  type VendorMenuItem,
  type MenuItemDetails,
} from "@/lib/vendor-menu";
import { readListingPhoto } from "@/lib/listing-photo-server";
import {
  getVendorSession,
  revalidateVendorWorkspace,
  SESSION_COOKIE,
  STOREFRONT_OWNER_COOKIE,
  vendorCookieOptions,
} from "@/lib/vendor-session";

function integer(min: number, max: number, message: string) {
  return z
    .string()
    .trim()
    .regex(/^\d+$/, message)
    .transform(Number)
    .pipe(z.number().int(message).min(min, message).max(max, message));
}

const portionsSchema = integer(
  0,
  99_999,
  "Enter a whole number from 0 to 99,999.",
).or(z.literal("").transform(() => null));
const detailsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter a dish name.")
    .max(100, "Use up to 100 characters."),
  category: z
    .string()
    .trim()
    .min(1, "Enter a category.")
    .max(60, "Use up to 60 characters."),
  price: integer(
    1,
    10_000_000,
    "Enter a whole-naira price from ₦1 to ₦10,000,000.",
  ),
  status: z.enum(["available", "paused"], {
    error: "Choose a service status.",
  }),
  portions: portionsSchema,
  station: z.string().trim().max(60, "Use up to 60 characters."),
  prepMinutes: integer(
    1,
    1_440,
    "Enter a whole number from 1 to 1,440 minutes.",
  ).or(z.literal("").transform(() => null)),
  description: z.string().trim().max(500, "Use up to 500 characters."),
  ingredients: z.string().trim().max(1_500, "Use up to 1,500 characters."),
  allergens: z.string().trim().max(500, "Use up to 500 characters."),
  prepNotes: z.string().trim().max(2_000, "Use up to 2,000 characters."),
});

function itemTarget(data: FormData) {
  const itemId = data.get("itemId");
  const version = Number(data.get("version"));
  return typeof itemId === "string" &&
    itemId &&
    Number.isSafeInteger(version) &&
    version > 0
    ? { itemId, version }
    : null;
}

async function applyChange(
  data: FormData,
  change: MenuChange,
): Promise<MenuActionResult> {
  const workspaceId = data.get("workspaceId");
  if (typeof workspaceId !== "string" || !workspaceId) {
    return { ok: false, error: "Choose an outlet to manage its menu." };
  }
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  const result = changeVendorMenu(token, workspaceId, change);
  if (result.ok) {
    // A vendor already signed in before storefronts were added can recover this draft.
    const key = vendorStorefrontDeviceKey(token);
    if (key && jar.get(STOREFRONT_OWNER_COOKIE)?.value !== key) {
      jar.set(STOREFRONT_OWNER_COOKIE, key, {
        ...vendorCookieOptions,
        maxAge: 31536000,
      });
    }
    revalidateVendorWorkspace();
  } else refresh();
  return result;
}

export async function saveMenuItemAction(
  data: FormData,
): Promise<MenuActionResult> {
  const fields = Object.fromEntries(
    Object.keys(detailsSchema.shape).map((key) => [
      key,
      data.get(key) ?? (key === "status" ? "available" : ""),
    ]),
  );
  const parsed = detailsSchema.safeParse(fields);
  if (!parsed.success) {
    const fieldErrors: Partial<Record<keyof VendorMenuItem, string>> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as keyof typeof detailsSchema.shape;
      fieldErrors[field] ??= issue.message;
    }
    return {
      ok: false,
      error: "Check the highlighted dish details.",
      fieldErrors,
    };
  }
  const details: MenuItemDetails = parsed.data;
  if (data.has("photo")) {
    const vendor = await getVendorSession();
    if (
      !vendor ||
      vendor.selectedWorkspaceId !== data.get("workspaceId") ||
      !canManageMenu(vendor.role)
    )
      return {
        ok: false,
        error: "Choose a workspace where you can manage the menu.",
      };
    const result = await readListingPhoto(data, "photo");
    if (!result.ok)
      return {
        ok: false,
        error: result.error,
        fieldErrors: { photo: result.error },
      };
    details.photo = result.photo;
  }
  if (!data.has("itemId") && !data.has("version")) {
    return applyChange(data, { kind: "add", details });
  }
  const target = itemTarget(data);
  if (!target) return { ok: false, error: "Reopen this dish and try again." };
  return applyChange(data, { kind: "edit", ...target, details });
}

export async function updateMenuServiceAction(
  data: FormData,
): Promise<MenuActionResult> {
  const target = itemTarget(data);
  if (!target) return { ok: false, error: "Reopen this dish and try again." };
  const operation = data.get("operation");
  switch (operation) {
    case "pause":
    case "resume":
    case "archive":
    case "restore":
      return applyChange(data, { ...target, kind: operation });
    case "restock":
    case "set-stock": {
      if (operation === "restock") {
        const result = integer(
          1,
          99_999,
          "Enter 1 to 99,999 whole portions.",
        ).safeParse(data.get("quantity"));
        if (result.success)
          return applyChange(data, {
            ...target,
            kind: operation,
            quantity: result.data,
          });
      } else {
        const result = portionsSchema.safeParse(data.get("portions"));
        if (result.success)
          return applyChange(data, {
            ...target,
            kind: operation,
            portions: result.data,
          });
      }
      const error =
        operation === "restock"
          ? "Enter 1 to 99,999 whole portions to add."
          : "Enter 0 to 99,999 whole portions or leave the count blank.";
      return { ok: false, error, fieldErrors: { portions: error } };
    }
    default:
      return { ok: false, error: "Choose a menu action." };
  }
}
