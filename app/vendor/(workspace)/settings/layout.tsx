import type { ReactNode } from "react";
import { VendorAccountSettings } from "@/components/vendor/settings";
import { requireVendorPage } from "@/lib/vendor-workspace";

export default async function SettingsLayout({
  children,
}: {
  children: ReactNode;
}) {
  const vendor = await requireVendorPage("settings");
  return (
    <VendorAccountSettings
      key={vendor.selectedWorkspaceId}
      vendor={{
        businessName: vendor.businessName,
        email: vendor.email,
        outletName: vendor.outletName,
        outletOpen: vendor.outletOpen,
        role: vendor.role,
        selectedWorkspaceId: vendor.selectedWorkspaceId,
        settings: vendor.settings,
      }}
    >
      {children}
    </VendorAccountSettings>
  );
}
