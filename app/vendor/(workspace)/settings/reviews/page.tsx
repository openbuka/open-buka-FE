import { VendorStoreReviews } from "@/components/vendor/store-reviews";
import { requireVendorPage } from "@/lib/vendor-workspace";

export const metadata = { title: "Customer reviews" };

export default async function ReviewsPage() {
  const vendor = await requireVendorPage("settings");
  return (
    <VendorStoreReviews
      businessName={vendor.businessName}
      outletName={vendor.outletName}
      reviews={vendor.reviews}
    />
  );
}
