import { VendorSuppliers } from "@/components/vendor/suppliers";
import { getOutletSupplies } from "@/lib/vendor-supply-service";
import { requireVendorPage } from "@/lib/vendor-workspace";

export const metadata = { title: "Suppliers" };

export default async function SuppliersPage() {
  const vendor = await requireVendorPage("suppliers");
  const { partners, movements } = await getOutletSupplies(
    "suppliers",
    vendor.selectedWorkspaceId,
  );
  return (
    <VendorSuppliers
      key={vendor.selectedWorkspaceId}
      suppliers={partners}
      movements={movements}
      workspaceId={vendor.selectedWorkspaceId}
      outletName={vendor.outletName}
    />
  );
}
