import { StorefrontEditor } from "@/components/vendor/storefront-editor";
import { getVendorStorefront } from "@/app/vendor/storefront-actions";
import { requireVendorPage } from "@/lib/vendor-workspace";

export const metadata = { title: "Your storefront" };

export default async function StorefrontPage() {
  const vendor = await requireVendorPage("storefront");
  const storefront = await getVendorStorefront();
  return (
    <StorefrontEditor
      key={vendor.selectedWorkspaceId}
      workspaceId={vendor.selectedWorkspaceId}
      businessName={vendor.businessName}
      outletName={vendor.outletName}
      outletOpen={vendor.outletOpen}
      storefront={storefront}
    />
  );
}
