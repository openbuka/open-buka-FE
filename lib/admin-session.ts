import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { findAdminLogin } from "./admin-credentials.mjs";
import { vendorDatabase } from "./vendor-database";

export const ADMIN_SESSION_COOKIE = "openbuka_admin_session";
export const adminCookieOptions = {
  path: "/admin",
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
} as const;

export async function getAdminSession(): Promise<{
  email: string;
  name: string;
} | null> {
  const token = (await cookies()).get(ADMIN_SESSION_COOKIE)?.value;
  if (!token) return null;
  await io();
  return findAdminLogin(vendorDatabase(), token);
}

export async function requireAdminSession() {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/sign-in");
  return admin;
}
