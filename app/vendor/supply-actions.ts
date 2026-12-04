"use server";

import { refresh, revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import { normalizePhoneNumber } from "@/lib/phone-number";
import { vendorStorefrontDeviceKey } from "@/lib/vendor-identity";
import {
  SESSION_COOKIE,
  STOREFRONT_OWNER_COOKIE,
  vendorCookieOptions,
} from "@/lib/vendor-session";
import type { SupplyChange } from "@/lib/vendor-supplies";
import { changeOutletSupplies } from "@/lib/vendor-supply-service";

const name = z
  .string()
  .trim()
  .min(1, "Enter a name.")
  .max(120, "Use up to 120 characters for the name.");
const quantityError =
  "Enter a quantity from 0 to 1,000,000 with up to three decimal places.";
const quantity = z
  .string()
  .trim()
  .regex(/^(?:\d+(?:\.\d{0,3})?|\.\d{1,3})$/, quantityError)
  .transform(Number)
  .pipe(z.number().min(0, quantityError).max(1_000_000, quantityError));
const note = z
  .string()
  .trim()
  .max(800, "Use up to 800 characters for notes.")
  .default("");
const id = z.uuid("Reopen the record and try again.");
const target = z.object({
  id,
  version: z.string().regex(/^\d+$/).transform(Number).pipe(z.int().positive()),
});
const partnerDetails = z.object({
  name,
  kind: z.enum(["resale", "supplier"], "Choose a supplier type."),
  contactName: z
    .string()
    .trim()
    .max(120, "Use up to 120 characters for the contact name.")
    .default(""),
  phone: z
    .string()
    .trim()
    .max(40, "Use up to 40 characters for the phone number.")
    .default("")
    .transform((value, context) => {
      if (!value) return "";
      const normalized = normalizePhoneNumber(value);
      if (normalized) return normalized;
      context.addIssue({
        code: "custom",
        message: "Enter a valid phone number.",
      });
      return z.NEVER;
    }),
  email: z
    .string()
    .trim()
    .max(254, "Use up to 254 characters for the email address.")
    .pipe(
      z.union(
        [z.literal(""), z.email("Enter a valid email address.")],
        "Enter a valid email address.",
      ),
    )
    .default(""),
  notes: note,
});
const itemDetails = z.object({
  name,
  kind: z.enum(
    ["resale", "ingredient", "supply"],
    "Choose an inventory category.",
  ),
  unit: z
    .string()
    .trim()
    .min(1, "Enter a stock unit.")
    .max(32, "Use up to 32 characters for the stock unit."),
  reorderLevel: quantity,
});
const movementDetails = z.object({
  requestId: z.uuid("Reopen the stock movement form and try again."),
  itemId: id,
  kind: z.enum(
    ["received", "used", "sold", "waste"],
    "Choose a stock movement type.",
  ),
  quantity: quantity.refine(
    (value) => value > 0,
    "Enter a quantity greater than zero.",
  ),
  partnerId: z
    .uuid("Choose an active supplier.")
    .optional()
    .transform((value) => value ?? null),
  note,
});

function failure(error: string) {
  return { ok: false, error } as const;
}

function editTarget(data: FormData) {
  if (!data.has("id") && !data.has("version")) return {};
  const parsed = target.safeParse({
    id: data.get("id"),
    version: data.get("version"),
  });
  return parsed.success ? parsed.data : null;
}

async function applyChange(data: FormData, command: SupplyChange) {
  const workspaceId = data.get("workspaceId");
  if (typeof workspaceId !== "string" || !workspaceId)
    return failure("Choose an outlet and try again.");
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  const result = await changeOutletSupplies(token, workspaceId, command);
  if (result.ok) {
    const key = vendorStorefrontDeviceKey(token);
    if (key && jar.get(STOREFRONT_OWNER_COOKIE)?.value !== key) {
      jar.set(STOREFRONT_OWNER_COOKIE, key, {
        ...vendorCookieOptions,
        maxAge: 31_536_000,
      });
    }
    revalidatePath("/vendor/inventory");
    revalidatePath("/vendor/suppliers");
  } else refresh();
  return result;
}

export async function savePartnerAction(data: FormData) {
  const record = editTarget(data);
  if (!record) return failure("Reopen this supplier and try again.");
  const parsed = partnerDetails.safeParse(Object.fromEntries(data));
  if (!parsed.success) return failure(parsed.error.issues[0].message);
  return applyChange(data, {
    type: "partner",
    ...record,
    details: parsed.data,
  });
}

export async function setPartnerArchivedAction(data: FormData) {
  const parsed = target.safeParse(Object.fromEntries(data));
  const archive = data.get("archived");
  if (!parsed.success || (archive !== "true" && archive !== "false"))
    return failure("Reopen this supplier and try again.");
  return applyChange(data, {
    type: "archive",
    ...parsed.data,
    archived: archive === "true",
  });
}

export async function saveStockItemAction(data: FormData) {
  const record = editTarget(data);
  if (!record) return failure("Reopen this stock item and try again.");
  if (data.has("id") && data.has("openingQuantity"))
    return failure("Record a stock movement to change an existing balance.");
  const parsed = itemDetails.safeParse(Object.fromEntries(data));
  if (!parsed.success) return failure(parsed.error.issues[0].message);
  const initial = data.get("openingQuantity");
  const opening = quantity.safeParse(
    initial === null || initial === "" ? "0" : initial,
  );
  if (!opening.success) return failure(opening.error.issues[0].message);
  return applyChange(data, {
    type: "item",
    ...record,
    details: parsed.data,
    openingQuantity: opening.data,
  });
}

export async function recordStockMovementAction(data: FormData) {
  const parsed = movementDetails.safeParse(Object.fromEntries(data));
  if (!parsed.success) return failure(parsed.error.issues[0].message);
  if (parsed.data.kind === "received" && !parsed.data.partnerId)
    return failure("Choose a supplier for this delivery.");
  if (parsed.data.kind !== "received" && parsed.data.partnerId)
    return failure("Select a supplier only when receiving a delivery.");
  return applyChange(data, { type: "movement", ...parsed.data });
}
