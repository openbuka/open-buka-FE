import { VendorPasswordSettings } from "@/components/vendor/settings-security";
import { requireVendorPage } from "@/lib/vendor-workspace";

export const metadata = { title: "Account password" };

export default async function PasswordPage() {
  const vendor = await requireVendorPage("settings");
  return <VendorPasswordSettings settings={vendor.settings} />;
}
