import { VendorAnalytics } from "@/components/vendor/analytics";
import { requireVendorPage, vendorClock } from "@/lib/vendor-workspace";

export const metadata = { title: "Sales analytics" };

export default async function AnalyticsPage() {
  const vendor = await requireVendorPage("analytics");
  return (
    <VendorAnalytics
      days={vendor.analyticsDays}
      today={vendorClock().today}
      workspaceId={vendor.selectedWorkspaceId}
    />
  );
}
