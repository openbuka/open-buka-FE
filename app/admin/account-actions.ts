"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  changeAdminPassword,
  updateAdminProfile,
} from "@/lib/admin-credentials.mjs";
import { ADMIN_SESSION_COOKIE } from "@/lib/admin-session";
import { vendorDatabase } from "@/lib/vendor-database";

type SettingsState = { success?: string; error?: string };

async function sessionToken() {
  const token = (await cookies()).get(ADMIN_SESSION_COOKIE)?.value;
  if (!token) redirect("/admin/sign-in");
  return token;
}

export async function saveAdminProfile(
  _previous: SettingsState,
  data: FormData,
): Promise<SettingsState> {
  const token = await sessionToken();
  const result = await updateAdminProfile(vendorDatabase(), token, {
    name: data.get("name"),
    email: data.get("email"),
    currentPassword: data.get("currentPassword"),
  });
  if (!result.ok) return { error: result.error };
  revalidatePath("/admin", "layout");
  return { success: "Profile saved." };
}

export async function saveAdminPassword(
  _previous: SettingsState,
  data: FormData,
): Promise<SettingsState> {
  const token = await sessionToken();
  const newPassword = data.get("newPassword");
  if (newPassword !== data.get("confirmPassword")) {
    return { error: "The new passwords do not match." };
  }
  const result = await changeAdminPassword(vendorDatabase(), token, {
    currentPassword: data.get("currentPassword"),
    newPassword,
  });
  if (!result.ok) return { error: result.error };
  return { success: "Password changed." };
}
