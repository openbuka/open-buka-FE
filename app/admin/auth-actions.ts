"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  authenticateAdmin,
  revokeAdminLogin,
} from "@/lib/admin-credentials.mjs";
import { ADMIN_SESSION_COOKIE, adminCookieOptions } from "@/lib/admin-session";
import { vendorDatabase } from "@/lib/vendor-database";

export async function adminSignIn(
  _previous: { error?: string; email?: string },
  data: FormData,
) {
  const jar = await cookies();
  const email = data.get("email");
  const session = await authenticateAdmin(
    vendorDatabase(),
    email,
    data.get("password"),
    jar.get(ADMIN_SESSION_COOKIE)?.value,
  );
  if (!session)
    return {
      error: "Check your email and password and try again.",
      email: typeof email === "string" ? email.slice(0, 254) : "",
    };
  jar.set(ADMIN_SESSION_COOKIE, session.token, {
    ...adminCookieOptions,
    expires: new Date(session.expires),
  });
  revalidatePath("/admin", "layout");
  redirect("/admin/dashboard");
}

export async function adminSignOut() {
  const jar = await cookies();
  revokeAdminLogin(vendorDatabase(), jar.get(ADMIN_SESSION_COOKIE)?.value);
  jar.set(ADMIN_SESSION_COOKIE, "", { ...adminCookieOptions, maxAge: 0 });
  revalidatePath("/admin", "layout");
  redirect("/admin/sign-in");
}
