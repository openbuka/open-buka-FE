import { VendorMenuManager } from "@/components/vendor/menu-manager";
import { KitchenPrepList } from "@/components/vendor/kitchen-prep-list";
import { requireVendorPage } from "@/lib/vendor-workspace";

export const metadata = { title: "Your menu" };

export default async function MenuPage() {
  const vendor = await requireVendorPage("menu");
  return (
    <VendorMenuManager
      items={vendor.menuItems}
      role={vendor.role}
      outletName={vendor.outletName}
      workspaceId={vendor.selectedWorkspaceId}
      prepList={
        vendor.role === "management" || vendor.role === "kitchen" ? (
          <KitchenPrepList orders={vendor.orders} menu={vendor.menuItems} />
        ) : undefined
      }
    />
  );
}
