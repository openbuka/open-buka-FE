import { Suspense, type ReactNode } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdminSession } from "@/lib/admin-session";
import AdminLoading from "../loading";

async function SignedInWorkspace({ children }: { children: ReactNode }) {
  const { email, name } = await requireAdminSession();
  return (
    <AdminShell email={email} name={name}>
      {children}
    </AdminShell>
  );
}

export default function AdminWorkspaceLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <SignedInWorkspace>{children}</SignedInWorkspace>
    </Suspense>
  );
}
