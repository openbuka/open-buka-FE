"use server";

import { refresh, revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import {
  VENDOR_ROLES,
  type TeamActionResult,
  type VendorRole,
} from "@/lib/vendor-auth-types";
import { changeVendorTeam, type TeamMemberChange } from "@/lib/vendor-identity";
import { SESSION_COOKIE } from "@/lib/vendor-session";

const detailsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter the member’s name.")
    .max(100, "Use up to 100 characters for the name."),
  email: z
    .string()
    .trim()
    .max(254, "Use up to 254 characters for the email.")
    .pipe(z.email("Enter a valid email address.")),
  role: z.custom<VendorRole>(
    (value) => typeof value === "string" && Object.hasOwn(VENDOR_ROLES, value),
    "Choose a workspace role.",
  ),
});

function memberTarget(data: FormData) {
  const memberId = data.get("memberId");
  const rawVersion = data.get("version");
  const version = typeof rawVersion === "string" ? Number(rawVersion) : 0;
  if (
    typeof memberId === "string" &&
    memberId &&
    Number.isSafeInteger(version) &&
    version >= 1
  ) {
    return { memberId, version };
  }
}

async function applyChange(data: FormData, change: TeamMemberChange) {
  const workspaceId = data.get("workspaceId");
  if (typeof workspaceId !== "string") {
    return {
      ok: false,
      error: "Choose an outlet to manage its team.",
    } as const;
  }
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const result = changeVendorTeam(token, workspaceId, change);
  if (result.ok) revalidatePath("/vendor/team");
  else refresh();
  return result;
}

export async function saveTeamMemberAction(
  data: FormData,
): Promise<TeamActionResult> {
  const parsed = detailsSchema.safeParse({
    name: data.get("name") ?? "",
    email: data.get("email") ?? "",
    role: data.get("role"),
  });
  if (!parsed.success) {
    const errors = z.flattenError(parsed.error).fieldErrors;
    return {
      ok: false,
      error: "Check the highlighted details.",
      fieldErrors: {
        name: errors.name?.[0],
        email: errors.email?.[0],
        role: errors.role?.[0],
      },
    };
  }
  if (!data.has("memberId") && !data.has("version")) {
    return applyChange(data, { kind: "add", details: parsed.data });
  }
  const target = memberTarget(data);
  if (!target)
    return { ok: false, error: "Reopen this member’s details and try again." };
  return applyChange(data, { kind: "edit", ...target, details: parsed.data });
}

export async function removeTeamMemberAction(
  data: FormData,
): Promise<TeamActionResult> {
  const target = memberTarget(data);
  if (!target)
    return { ok: false, error: "Reopen this member’s details and try again." };
  return applyChange(data, { kind: "remove", ...target });
}
