import type { ReactNode } from "react";
import { requireSelectedVendor, vendorClock } from "@/lib/vendor-workspace";
import { VendorWorkspaceShell } from "@/components/vendor/workspace-shell";
import "@/components/vendor/dashboard.css";

export default async function WorkspaceLayout({
  children,
}: {
  children: ReactNode;
}) {
  const vendor = await requireSelectedVendor();
  const { today, daypart } = vendorClock();
  const {
    role,
    businessName,
    outletName,
    settings,
    orders,
    workspaces,
    preferredWorkspaceId,
    selectedWorkspaceId,
  } = vendor;
  return (
    <VendorWorkspaceShell
      key={selectedWorkspaceId}
      vendor={{
        role,
        businessName,
        outletName,
        settings,
        orders,
        workspaces,
        preferredWorkspaceId,
        selectedWorkspaceId,
      }}
      today={today}
      greeting={`Good ${daypart}${vendor.displayName ? ", " + vendor.displayName : ""}`}
    >
      {children}
    </VendorWorkspaceShell>
  );
}
