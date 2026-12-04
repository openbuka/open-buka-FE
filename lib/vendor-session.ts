import "server-only";
import { io, revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { lookupVendorSession } from "@/lib/vendor-identity";

export const STOREFRONT_OWNER_COOKIE = "openbuka_storefront_device";
export const SESSION_COOKIE = "openbuka_vendor_preview";
export const CHALLENGE_COOKIE = "openbuka_vendor_challenge";
export const vendorCookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/vendor",
} as const;

export async function getVendorSession() {
  const jar = await cookies();
  // A runtime prefetch can carry cookies. Check the live session and its expiry at navigation time.
  await io();
  return lookupVendorSession(jar.get(SESSION_COOKIE)?.value);
}

export async function requireVendorSession() {
  const vendor = await getVendorSession();
  if (!vendor) redirect("/vendor/sign-in");
  return vendor;
}

export function revalidateVendorWorkspace() {
  revalidatePath("/vendor", "layout");
}
