"use server";

import { revalidatePath } from "next/cache";
import { reviewApplication } from "@/lib/admin-operations";

export async function reviewApplicationAction(data: FormData) {
  const result = await reviewApplication(data);
  revalidatePath("/admin", "layout");
  if (result.ok) revalidatePath("/vendor/settings", "layout");
  return result;
}
