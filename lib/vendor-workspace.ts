import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { requireVendorSession } from "./vendor-session";
import {
  availableVendorPages,
  vendorHomePath,
  type VendorView,
} from "./vendor-navigation";

export const requireSelectedVendor = cache(async () => {
  const vendor = await requireVendorSession();
  if (!vendor.selectedWorkspaceId) redirect("/vendor/workspaces");
  return { ...vendor, selectedWorkspaceId: vendor.selectedWorkspaceId };
});

export async function requireVendorPage(view: VendorView) {
  const vendor = await requireSelectedVendor();
  if (!availableVendorPages(vendor.role).some((page) => page.key === view)) {
    redirect(vendorHomePath(vendor.role));
  }
  return vendor;
}

export const vendorClock = cache(() => {
  const now = new Date();
  const timeZone = "Africa/Lagos";
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone }).format(now);
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone,
      hour: "numeric",
      hourCycle: "h23",
    }).format(now),
  );
  const daypart = hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
  return { today, daypart };
});
