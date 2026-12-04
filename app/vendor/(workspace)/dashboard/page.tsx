import { VendorDashboard } from "@/components/vendor/dashboard";
import { LegacyVendorLink } from "@/components/vendor/legacy-vendor-link";
import { requireSelectedVendor, vendorClock } from "@/lib/vendor-workspace";
import { vendorHomePath } from "@/lib/vendor-navigation";
import { orderMenuItem } from "@/lib/vendor-menu";

export const metadata = { title: "Vendor dashboard" };

export default async function DashboardPage({
  searchParams,
}: PageProps<"/vendor/dashboard">) {
  const vendor = await requireSelectedVendor();
  const home = vendorHomePath(vendor.role);
  if (home !== "/vendor/dashboard")
    return <LegacyVendorLink fallbackPath={home} />;
  const {
    role,
    orders,
    menuItems,
    selectedWorkspaceId,
    outletName,
    outletOpen,
    analyticsDays,
    workspaces,
    businessName,
  } = vendor;
  const { order } = await searchParams;
  return (
    <>
      <LegacyVendorLink />
      <VendorDashboard
        vendor={{
          role,
          orders,
          menuItems: role === "management" ? [] : menuItems.map(orderMenuItem),
          selectedWorkspaceId,
          outletName,
          outletOpen,
          analyticsDays,
          workspaces,
          businessName,
        }}
        today={vendorClock().today}
        orderRef={typeof order === "string" ? order : undefined}
      />
    </>
  );
}
