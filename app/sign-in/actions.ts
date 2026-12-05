"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  FOODIE_EMAIL_COOKIE,
  FOODIE_SESSION_COOKIE,
  emailCookieOptions,
  foodieAuthRequest,
  foodieEmailSchema,
  foodieUserSchema,
  getPendingFoodieChallenge,
  registerFoodieSession,
  sessionCookieOptions,
} from "@/lib/foodie-session";

export type FoodieAuthState = {
  email?: string;
  resendAt?: number;
  error?: string;
  fieldErrors?: { email?: string; code?: string };
};

const unavailable =
  "Email sign-in is temporarily unavailable. Please try again later.";
const verifiedSession = z.object({
  access_token: z.string().min(1),
  expires_in: z.number().int().positive(),
  user: foodieUserSchema,
});

export async function requestFoodieCode(
  _previous: FoodieAuthState,
  data: FormData,
): Promise<FoodieAuthState> {
  const result = foodieEmailSchema.safeParse(data.get("email"));
  if (!result.success) {
    return { fieldErrors: { email: "Enter a valid email address." } };
  }
  const email = result.data;
  const previous = await getPendingFoodieChallenge();
  if (previous?.email === email && previous.resendAt > Date.now()) {
    return {
      resendAt: previous.resendAt,
      error: "Please wait before requesting another code.",
    };
  }
  const response = await foodieAuthRequest("otp", {
    body: { email, create_user: true },
  });
  if (response?.status === 429) {
    return { error: "Please wait before requesting another code." };
  }
  if (!response?.ok) return { error: unavailable };
  const challenge = { email, resendAt: Date.now() + 60_000 };
  (await cookies()).set(FOODIE_EMAIL_COOKIE, JSON.stringify(challenge), {
    ...emailCookieOptions,
    maxAge: 3600,
  });
  return challenge;
}

export async function verifyFoodieCode(
  _previous: FoodieAuthState,
  data: FormData,
): Promise<FoodieAuthState> {
  const email = (await getPendingFoodieChallenge())?.email;
  if (!email || data.get("email") !== email) {
    return {
      error: "This sign-in request has changed or expired. Request a new code.",
    };
  }
  const code = data.get("code");
  if (typeof code !== "string" || !/^\d{6}$/.test(code)) {
    return {
      fieldErrors: { code: "Enter the six-digit code from your email." },
    };
  }
  const response = await foodieAuthRequest("verify", {
    body: { email, token: code, type: "email" },
  });
  if (response?.status === 429) {
    return { error: "Too many attempts. Please wait before trying again." };
  }
  if (response && [400, 403, 422].includes(response.status)) {
    return {
      fieldErrors: {
        code: "That code is incorrect or has expired. Try again or request a new code.",
      },
    };
  }
  if (!response?.ok) return { error: unavailable };
  const result = verifiedSession.safeParse(
    await response.json().catch(() => null),
  );
  if (!result.success || result.data.user.email !== email)
    return { error: unavailable };
  try {
    if (
      !registerFoodieSession(
        result.data.user,
        result.data.access_token,
        result.data.expires_in,
      )
    ) {
      return { error: "This account cannot sign in. Contact OpenBuka for help." };
    }
  } catch {
    return { error: unavailable };
  }
  const jar = await cookies();
  jar.set(FOODIE_SESSION_COOKIE, result.data.access_token, {
    ...sessionCookieOptions,
    maxAge: result.data.expires_in,
  });
  jar.set(FOODIE_EMAIL_COOKIE, "", { ...emailCookieOptions, maxAge: 0 });
  redirect("/saved");
}

export async function cancelFoodieCode() {
  (await cookies()).set(FOODIE_EMAIL_COOKIE, "", {
    ...emailCookieOptions,
    maxAge: 0,
  });
}

export async function signOutFoodie() {
  const jar = await cookies();
  const token = jar.get(FOODIE_SESSION_COOKIE)?.value;
  if (token) await foodieAuthRequest("logout?scope=local", { token });
  jar.set(FOODIE_SESSION_COOKIE, "", { ...sessionCookieOptions, maxAge: 0 });
  jar.set(FOODIE_EMAIL_COOKIE, "", { ...emailCookieOptions, maxAge: 0 });
  redirect("/sign-in");
}
