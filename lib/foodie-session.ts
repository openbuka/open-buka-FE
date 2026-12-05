import "server-only";
import { createHash } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { z } from "zod";
import {
  getFoodieSessionVersion,
  storeFoodieSessionVersion,
} from "./user-registry";
import { resolveVerifiedFoodie } from "./managed-foodies";
import { inVendorTransaction } from "./vendor-database";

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

export const foodieUserSchema = z.object({
  id: z.string().min(1).max(255).optional(),
  email: foodieEmailSchema,
});

type FoodieUser = z.infer<typeof foodieUserSchema>;

function foodieSubject(user: FoodieUser) {
  // Supabase returns its account ID. Older email-only responses still come
  // from the issuer after it has verified the address or access token.
  return user.id ? `id:${user.id}` : `email:${user.email}`;
}

const tokenDigest = (token: string) =>
  createHash("sha256").update(token).digest("hex");

export function registerFoodieSession(
  user: FoodieUser,
  token: string,
  expiresIn: number,
) {
  const subject = foodieSubject(user);
  return inVendorTransaction(() => {
    const version = resolveVerifiedFoodie(subject, user.email, true);
    return (
      version !== null &&
      storeFoodieSessionVersion(
        subject,
        tokenDigest(token),
        version,
        Date.now() + expiresIn * 1000,
      )
    );
  });
}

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
    const user = foodieUserSchema.safeParse(
      await response.json().catch(() => null),
    );
    if (!user.success) return null;
    const { email } = user.data;
    const subject = foodieSubject(user.data);
    try {
      const digest = tokenDigest(token);
      if (getFoodieSessionVersion(subject, email, digest) !== null)
        return { email };
      // Older verified sessions can enrol once. Provisioned or restored accounts require a fresh OTP.
      return inVendorTransaction(() => {
        if (resolveVerifiedFoodie(subject, email, false) === null) return null;
        return getFoodieSessionVersion(subject, email, digest) === null
          ? null
          : { email };
      });
    } catch {
      return null;
    }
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
