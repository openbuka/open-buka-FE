import { notFound } from "next/navigation";
import { VendorDetails } from "@/components/admin/vendor-details";
import { getAdminVendor } from "@/lib/admin-vendors";

export const metadata = { title: "Vendor details" };

export default async function VendorDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const vendor = await getAdminVendor(slug);
  if (!vendor) notFound();
  return <VendorDetails vendor={vendor} />;
}
