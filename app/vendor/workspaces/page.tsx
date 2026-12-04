import { VendorWorkspacePicker } from "@/components/vendor/auth-form";
import { requireVendorSession } from "@/lib/vendor-session";

export const metadata = { title: "Choose a vendor workspace" };

export default async function VendorWorkspacesPage() {
  const vendor = await requireVendorSession();
  return (
    <VendorWorkspacePicker
      key={
        vendor.selectedWorkspaceId ?? vendor.preferredWorkspaceId ?? vendor.id
      }
      vendor={{
        authPurpose: vendor.authPurpose,
        businessName: vendor.businessName,
        email: vendor.email,
        vendorType: vendor.vendorType,
        workspaces: vendor.workspaces,
        requestedRole: vendor.requestedRole,
        preferredWorkspaceId: vendor.preferredWorkspaceId,
        selectedWorkspaceId: vendor.selectedWorkspaceId,
      }}
    />
  );
}
