import { VendorOrderDesk } from "@/components/vendor/order-desk";
import { requireVendorPage, vendorClock } from "@/lib/vendor-workspace";
import { orderMenuItem } from "@/lib/vendor-menu";

export const metadata = { title: "Orders" };

export default async function OrdersPage({
  searchParams,
}: PageProps<"/vendor/orders">) {
  const vendor = await requireVendorPage("orders");
  const { order } = await searchParams;
  return (
    <VendorOrderDesk
      variant="orders"
      orders={vendor.orders}
      menuItems={vendor.menuItems.map(orderMenuItem)}
      role={vendor.role}
      workspaceId={vendor.selectedWorkspaceId}
      outletName={vendor.outletName}
      today={vendorClock().today}
      orderRef={typeof order === "string" ? order : undefined}
    />
  );
}
