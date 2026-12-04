import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { z } from "zod";

export const FOODIE_SESSION_COOKIE = "openbuka_foodie_session";
export const FOODIE_EMAIL_COOKIE = "openbuka_foodie_pending_email";
export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
} as const;
export const emailCookieOptions = { ...sessionCookieOptions, path: "/sign-in" };

export const foodieEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .pipe(z.email());

export async function foodieAuthRequest(
  path: "otp" | "verify" | "user" | "logout?scope=local",
  { body, token }: { body?: object; token?: string } = {},
) {
  const url = process.env.SUPABASE_URL;
  const key =
    process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  try {
    return await fetch(new URL(`/auth/v1/${path}`, url), {
      method: path === "user" ? "GET" : "POST",
      headers: {
        apikey: key,
        ...(body && { "Content-Type": "application/json" }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    return null;
  }
}

export const getFoodieSession = cache(
  async (): Promise<{ email: string } | null> => {
    const token = (await cookies()).get(FOODIE_SESSION_COOKIE)?.value;
    if (!token) return null;
    // Validate with the issuer. A cookie alone cannot establish a patron's identity.
    const response = await foodieAuthRequest("user", { token });
    if (!response?.ok) return null;
    const user = await response.json().catch(() => null);
    const result = foodieEmailSchema.safeParse(user?.email);
    return result.success ? { email: result.data } : null;
  },
);

const pendingChallenge = z.object({
  email: foodieEmailSchema,
  resendAt: z.number().int().nonnegative(),
});

export async function getPendingFoodieChallenge() {
  const value = (await cookies()).get(FOODIE_EMAIL_COOKIE)?.value;
  if (!value) return null;
  try {
    const result = pendingChallenge.safeParse(JSON.parse(value));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}
