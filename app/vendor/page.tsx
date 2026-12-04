import { redirect } from "next/navigation";
import { getVendorSession } from "@/lib/vendor-session";
import { vendorHomePath } from "@/lib/vendor-navigation";

export default async function VendorPage() {
  const vendor = await getVendorSession();
  if (!vendor) redirect("/vendor/sign-up");
  redirect(
    vendor.selectedWorkspaceId
      ? vendorHomePath(vendor.role)
      : "/vendor/workspaces",
  );
}
