"use server";

import { revalidatePath } from "next/cache";
import {
  createAdminDirectoryUser,
  deleteAdminDirectoryUser,
  editAdminDirectoryUser,
  setAdminUserAccess,
} from "@/lib/admin-users";

function refreshDirectory(kind: FormDataEntryValue | null) {
  revalidatePath("/admin/users");
  revalidatePath("/admin/dashboard");
  if (kind === "vendor") {
    revalidatePath("/admin/vendors");
    revalidatePath("/admin/applications");
  }
}

export async function createUserAction(data: FormData) {
  const result = await createAdminDirectoryUser(data);
  if (result.ok) refreshDirectory(result.kind);
  return result;
}

export async function editUserAction(data: FormData) {
  const result = await editAdminDirectoryUser(data);
  revalidatePath("/admin/users/[kind]/[id]", "page");
  if (result.ok) refreshDirectory(data.get("kind"));
  return result;
}

export async function deleteUserAction(data: FormData) {
  const result = await deleteAdminDirectoryUser(data);
  if (result.ok) refreshDirectory(data.get("kind"));
  else revalidatePath("/admin/users/[kind]/[id]", "page");
  return result;
}

export async function changeUserAccessAction(data: FormData) {
  const result = await setAdminUserAccess(data);
  // Refresh the record even after a stale submission so the next attempt
  // uses the access version currently held in the directory.
  revalidatePath("/admin/users/[kind]/[id]", "page");
  if (result.ok) revalidatePath("/admin/users");
  return result;
}
