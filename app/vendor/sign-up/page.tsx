import { VendorAuthForm } from "@/components/vendor/auth-form";

export const metadata = { title: "Vendor sign up" };

export default function VendorSignUpPage() {
  return <VendorAuthForm mode="register" />;
}
