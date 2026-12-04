import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { VendorAccountSettings } from "@/components/vendor/settings";
import { getVendorApplicationReview } from "@/lib/vendor-identity";
import { SESSION_COOKIE } from "@/lib/vendor-session";
import { requireVendorPage } from "@/lib/vendor-workspace";

export default async function SettingsLayout({
  children,
}: {
  children: ReactNode;
}) {
  const vendor = await requireVendorPage("settings");
  const application = getVendorApplicationReview(
    (await cookies()).get(SESSION_COOKIE)?.value,
    vendor.selectedWorkspaceId,
  );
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
        application,
      }}
    >
      {children}
    </VendorAccountSettings>
  );
}
