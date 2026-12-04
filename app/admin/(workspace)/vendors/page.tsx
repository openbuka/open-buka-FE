import { VendorDirectory } from "@/components/admin/vendor-directory";
import { getAdminVendors } from "@/lib/admin-vendors";

export const metadata = { title: "Vendor directory" };

export default async function VendorsPage() {
  return <VendorDirectory vendors={await getAdminVendors()} />;
}
