import { KitchenInventory } from "@/components/vendor/inventory";
import { getOutletSupplies } from "@/lib/vendor-supply-service";
import { requireVendorPage } from "@/lib/vendor-workspace";

export const metadata = { title: "Kitchen inventory" };

export default async function InventoryPage() {
  const vendor = await requireVendorPage("inventory");
  const supplies = await getOutletSupplies(
    "inventory",
    vendor.selectedWorkspaceId,
  );
  return (
    <KitchenInventory
      items={supplies.items}
      movements={supplies.movements}
      partners={supplies.partners
        .filter((partner) => !partner.archived)
        .map(({ id, name, kind }) => ({ id, name, kind }))}
      key={vendor.selectedWorkspaceId}
      workspaceId={vendor.selectedWorkspaceId}
      outletName={vendor.outletName}
    />
  );
}
