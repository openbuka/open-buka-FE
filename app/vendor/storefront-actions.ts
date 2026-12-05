"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { readListingPhoto } from "@/lib/listing-photo-server";
import { changeStorefront, getStorefrontSettings } from "@/lib/vendor-identity";
import {
  SESSION_COOKIE,
  STOREFRONT_OWNER_COOKIE,
  vendorCookieOptions,
} from "@/lib/vendor-session";
import { requireVendorPage } from "@/lib/vendor-workspace";
import { weekdays } from "@/lib/vendor-storefront";
import { stateValues } from "@/lib/nigerian-states";

export async function getVendorStorefront() {
  await requireVendorPage("storefront");
  const settings = getStorefrontSettings(
    (await cookies()).get(SESSION_COOKIE)?.value,
  );
  if (!settings) redirect("/vendor/sign-in");
  return settings;
}

const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const profileSchema = z.object({
  story: z.string().trim().max(2400),
  neighbourhood: z.string().trim().max(120),
  pickupAddress: z.string().trim().max(240),
  city: z.enum(stateValues).or(z.literal("")),
  hours: z
    .array(
      z.object({
        day: z.enum(weekdays),
        open: clock,
        close: clock,
        closed: z.boolean(),
      }),
    )
    .length(weekdays.length)
    .refine((rows) => rows.every((row, i) => row.day === weekdays[i])),
});

export async function saveStorefrontAction(data: FormData) {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  const workspaceId = data.get("workspaceId");
  const version = z.coerce
    .number()
    .int()
    .nonnegative()
    .safeParse(data.get("version"));
  const intent = z
    .enum(["save", "publish", "unpublish"])
    .safeParse(data.get("intent"));
  if (
    typeof workspaceId !== "string" ||
    !intent.success ||
    !data.has("version") ||
    !version.success ||
    !getStorefrontSettings(token)
  )
    return {
      ok: false,
      error: "Open the storefront in your management workspace and try again.",
    } as const;
  let details;
  if (intent.data !== "unpublish") {
    let hours: unknown;
    try {
      hours = JSON.parse(String(data.get("hours")));
    } catch {
      hours = null;
    }
    const fields = profileSchema.safeParse({
      hours,
      city: data.get("city"),
      story: data.get("story"),
      neighbourhood: data.get("neighbourhood"),
      pickupAddress: data.get("pickupAddress") ?? "",
    });
    if (!fields.success)
      return {
        ok: false,
        error:
          "Check your state, neighbourhood, kitchen story and weekly opening hours.",
      } as const;
    const photo = await readListingPhoto(data, "coverPhoto");
    if (!photo.ok) return { ok: false, error: photo.error } as const;
    details = { ...fields.data, coverPhoto: photo.photo };
  }
  const result = changeStorefront(
    token,
    workspaceId,
    version.data,
    intent.data,
    details,
  );
  if (!result.ok) return result;
  if (result.recoveryKey)
    jar.set(STOREFRONT_OWNER_COOKIE, result.recoveryKey, {
      ...vendorCookieOptions,
      maxAge: 31536000,
    });
  for (const path of [
    "/vendor/storefront",
    "/business/" + result.storefront.slug,
    "/discover",
    "/food",
    "/saved",
  ])
    revalidatePath(path);
  return { ok: true, storefront: result.storefront } as const;
}
