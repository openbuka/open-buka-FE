import { VendorTeam } from "@/components/vendor/team";
import { requireVendorPage } from "@/lib/vendor-workspace";

export const metadata = { title: "Your team" };

export default async function TeamPage() {
  const vendor = await requireVendorPage("team");
  return (
    <VendorTeam
      members={vendor.teamMembers}
      workspaceId={vendor.selectedWorkspaceId}
      businessName={vendor.businessName}
      outletName={vendor.outletName}
    />
  );
}
