import { notFound } from "next/navigation";
import { AdminUserDetailsView } from "@/components/admin/user-details";
import { getAdminUser } from "@/lib/admin-users";

export const metadata = { title: "User details" };

export default async function UserDetailsPage({
  params,
}: {
  params: Promise<{ kind: string; id: string }>;
}) {
  const { kind, id } = await params;
  const user = await getAdminUser(kind, id);
  if (!user) notFound();
  return <AdminUserDetailsView key={user.id} user={user} />;
}
