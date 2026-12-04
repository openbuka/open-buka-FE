import { redirect } from "next/navigation";
import { VendorAuthForm } from "@/components/vendor/auth-form";
import { getVendorSession } from "@/lib/vendor-session";
import { vendorHomePath } from "@/lib/vendor-navigation";

export const metadata = { title: "Vendor sign in" };

export default async function VendorSignInPage({
  searchParams,
}: PageProps<"/vendor/sign-in">) {
  const vendor = await getVendorSession();
  if (vendor)
    redirect(
      vendor.selectedWorkspaceId
        ? vendorHomePath(vendor.role)
        : "/vendor/workspaces",
    );
  const { account } = await searchParams;
  return (
    <VendorAuthForm
      mode="sign-in"
      notice={
        account === "deleted"
          ? "Your vendor account has been deleted."
          : undefined
      }
    />
  );
}
