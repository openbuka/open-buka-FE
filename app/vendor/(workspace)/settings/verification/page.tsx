import { VendorVerificationSettings } from "@/components/vendor/settings-security";
import { requireVendorPage } from "@/lib/vendor-workspace";

export const metadata = { title: "Identity verification" };

export default async function VerificationPage() {
  const vendor = await requireVendorPage("settings");
  return <VendorVerificationSettings settings={vendor.settings} />;
}
