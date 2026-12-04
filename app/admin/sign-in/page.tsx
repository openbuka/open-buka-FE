import { redirect } from "next/navigation";
import { AdminSignInForm } from "@/components/admin/sign-in-form";
import styles from "@/components/admin/sign-in.module.css";
import { SignInLayout } from "@/components/workspace/sign-in-layout";
import { getAdminSession } from "@/lib/admin-session";

export const metadata = { title: "Admin sign in" };

export default async function AdminSignInPage() {
  if (await getAdminSession()) redirect("/admin/dashboard");

  return (
    <SignInLayout
      workspace="OpenBuka Admin"
      context="Staff access"
      headline={["Marketplace", "operations."]}
      description="Review vendor applications and manage kitchen listings across OpenBuka."
    >
      <main
        id="main-content"
        className={styles.content}
        aria-labelledby="admin-login-heading"
      >
        <div className={styles.login}>
          <h1 id="admin-login-heading">Admin sign in</h1>
          <p className={styles.description}>
            Use your staff email and password to sign in.
          </p>
          <AdminSignInForm />
        </div>
      </main>
    </SignInLayout>
  );
}
