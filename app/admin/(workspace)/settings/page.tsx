import { AdminAccountSettings } from "@/components/admin/account-settings";
import { requireAdminSession } from "@/lib/admin-session";

export const metadata = { title: "Account settings" };

export default async function AccountSettingsPage() {
  const { name, email } = await requireAdminSession();
  return <AdminAccountSettings name={name} email={email} />;
}
