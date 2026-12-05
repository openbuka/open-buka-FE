"use server";

import { randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { refresh } from "next/cache";
import { cookies } from "next/headers";
import sharp from "sharp";
import { z } from "zod";
import {
  getVendorSettingsState,
  saveVendorProfile,
} from "@/lib/vendor-identity";
import {
  revalidateVendorWorkspace,
  SESSION_COOKIE,
} from "@/lib/vendor-session";
import {
  normalizePhoneNumber,
  PHONE_COUNTRIES,
  phoneDraftFromValue,
} from "@/lib/phone-number";
import {
  PROFILE_GENDERS,
  SETTINGS_UPLOAD_MAX_BYTES,
  VERIFICATION_DOCUMENT_TYPES,
  type SettingsActionResult,
} from "@/lib/vendor-settings";

const deriveKey = promisify(scrypt);
const profileSchema = z
  .object({
    firstName: z
      .string()
      .trim()
      .min(1, "Enter your first name.")
      .max(80, "Use up to 80 characters."),
    lastName: z
      .string()
      .trim()
      .min(1, "Enter your last name.")
      .max(80, "Use up to 80 characters."),
    email: z
      .string()
      .trim()
      .max(254, "Use up to 254 characters.")
      .pipe(z.email("Enter a valid contact email.")),
    phone: z.string().transform((value, context) => {
      const phone = normalizePhoneNumber(value);
      if (phone) return phone;
      context.addIssue({
        code: "custom",
        message: "Enter a valid mobile number for the selected country.",
      });
      return z.NEVER;
    }),
    gender: z.enum(PROFILE_GENDERS, "Choose a gender from the list."),
    taxId: z.string().trim().max(60, "Use up to 60 characters."),
    taxCountry: z.string().trim().max(80, "Use up to 80 characters."),
    address: z.string().trim().max(500, "Use up to 500 characters."),
  })
  .refine((profile) => !profile.taxId || profile.taxCountry, {
    path: ["taxCountry"],
    message: "Enter the country that issued your tax ID.",
  });

async function sessionToken() {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}
const expired: SettingsActionResult = {
  ok: false,
  error: "Your session expired. Sign in and open a workspace to continue.",
};
function stale(): SettingsActionResult {
  refresh();
  return {
    ok: false,
    error:
      "These settings changed in another tab. Reload the page to see the latest changes.",
  };
}
function saved(): SettingsActionResult {
  revalidateVendorWorkspace();
  return { ok: true };
}
function fieldError(field: string, message: string): SettingsActionResult {
  return { ok: false, error: message, fieldErrors: { [field]: message } };
}

export async function saveVendorProfileAction(
  data: FormData,
): Promise<SettingsActionResult> {
  const token = await sessionToken();
  const state = getVendorSettingsState(token);
  if (!state) return expired;
  if (Number(data.get("version")) !== state.values.profileVersion)
    return stale();
  const profile = profileSchema.safeParse(
    Object.fromEntries(
      Object.keys(profileSchema.shape).map((key) => [key, data.get(key) ?? ""]),
    ),
  );
  if (!profile.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of profile.error.issues)
      fieldErrors[String(issue.path[0])] ??= issue.message;
    return {
      ok: false,
      error: "Check the highlighted profile details.",
      fieldErrors,
    };
  }
  const { phone } = profile.data;
  // Several regions share a calling code. Retain the vendor’s selection on reload.
  const selected = PHONE_COUNTRIES.find(
    ({ country, callingCode }) =>
      country === data.get("phoneCountry") &&
      phone.startsWith("+" + callingCode),
  );
  const updated = saveVendorProfile(token, {
    ...profile.data,
    phoneCountry: selected?.country ?? phoneDraftFromValue(phone).country,
  });
  return updated ? saved() : expired;
}

function acceptedFile(data: FormData, key: string) {
  const file = data.get(key);
  return file instanceof File &&
    file.size > 0 &&
    file.size <= SETTINGS_UPLOAD_MAX_BYTES
    ? file
    : null;
}
function fileFormat(bytes: Buffer) {
  if (
    bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  )
    return "png";
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return "jpeg";
  if (
    bytes.toString("ascii", 0, 4) === "RIFF" &&
    bytes.toString("ascii", 8, 12) === "WEBP"
  )
    return "webp";
  if (
    /^%PDF-\d\.\d/.test(bytes.toString("latin1", 0, 8)) &&
    /%%EOF\s*$/.test(bytes.subarray(-1024).toString("latin1"))
  )
    return "pdf";
  return null;
}

export async function saveVendorPhotoAction(
  data: FormData,
): Promise<SettingsActionResult> {
  const token = await sessionToken();
  const state = getVendorSettingsState(token);
  if (!state) return expired;
  const version = Number(data.get("version"));
  if (version !== state.values.photoVersion) return stale();
  let photo: string | null = null;
  if (data.get("remove") !== "true") {
    const file = acceptedFile(data, "photo");
    if (!file) return fieldError("photo", "Choose a photo up to 768 KB.");
    try {
      const bytes = Buffer.from(await file.arrayBuffer());
      const format = fileFormat(bytes);
      if (!format || format === "pdf")
        return fieldError("photo", "Choose a JPEG, PNG or WebP photo.");
      const result = await sharp(bytes, {
        limitInputPixels: 32_000_000,
        failOn: "error",
      })
        .rotate()
        .resize(256, 256, { fit: "cover" })
        .webp({ quality: 82 })
        .toBuffer();
      photo = "data:image/webp;base64," + result.toString("base64");
    } catch {
      return fieldError(
        "photo",
        "This photo could not be read. Choose a different image.",
      );
    }
  }
  if (getVendorSettingsState(token) !== state) return expired;
  if (version !== state.values.photoVersion) return stale();
  state.values.photo = photo;
  state.values.useDefaultAvatar = false;
  state.values.photoVersion++;
  return saved();
}

export async function saveVendorNotificationsAction(
  data: FormData,
): Promise<SettingsActionResult> {
  const state = getVendorSettingsState(await sessionToken());
  if (!state) return expired;
  if (Number(data.get("version")) !== state.values.notificationsVersion)
    return stale();
  state.values.notifications = {
    newOrders: data.get("newOrders") === "on",
    preparingOrders: data.get("preparingOrders") === "on",
    readyOrders: data.get("readyOrders") === "on",
    notificationSound: data.has("notificationSound")
      ? data.get("notificationSound") === "true"
      : state.values.notifications.notificationSound,
  };
  state.values.notificationsVersion++;
  return saved();
}

type StoredPassword = NonNullable<
  NonNullable<ReturnType<typeof getVendorSettingsState>>["password"]
>;
async function correctPassword(
  value: FormDataEntryValue | null,
  secret: StoredPassword,
) {
  if (typeof value !== "string" || !value.length || value.length > 128)
    return false;
  const digest = (await deriveKey(value, secret.salt, 64)) as Buffer;
  return timingSafeEqual(digest, secret.hash);
}

export async function saveVendorPasswordAction(
  data: FormData,
): Promise<SettingsActionResult> {
  const token = await sessionToken();
  const state = getVendorSettingsState(token);
  if (!state) return expired;
  const previous = state.password;
  const currentPassword = data.get("currentPassword");
  if (previous && !currentPassword) {
    // Another tab may have set the first password since this form opened.
    refresh();
    return fieldError("currentPassword", "Enter your current password.");
  }
  if (!previous && currentPassword)
    return fieldError(
      "currentPassword",
      "Leave this field blank to set your first password.",
    );
  const newPassword = data.get("newPassword");
  if (
    typeof newPassword !== "string" ||
    newPassword.length < 12 ||
    newPassword.length > 128
  ) {
    return fieldError(
      "newPassword",
      "Use a password between 12 and 128 characters.",
    );
  }
  if (data.get("confirmPassword") !== newPassword)
    return fieldError("confirmPassword", "The passwords do not match.");
  if (previous) {
    if (!(await correctPassword(currentPassword, previous)))
      return fieldError(
        "currentPassword",
        "Your current password is incorrect.",
      );
    if (newPassword === currentPassword)
      return fieldError("newPassword", "Choose a different password.");
  }
  const salt = randomBytes(16);
  const hash = (await deriveKey(newPassword, salt, 64)) as Buffer;
  if (getVendorSettingsState(token) !== state) return expired;
  if (state.password !== previous) return stale();
  state.password = { salt, hash };
  state.values.hasPassword = true;
  return saved();
}

export async function submitVendorVerificationAction(
  data: FormData,
): Promise<SettingsActionResult> {
  const token = await sessionToken();
  const state = getVendorSettingsState(token);
  if (!state) return expired;
  // A repeated submission only retrieves the existing acknowledgement.
  if (state.values.verification) return saved();
  const legalName = data.get("legalName");
  if (
    typeof legalName !== "string" ||
    legalName.trim().length < 2 ||
    legalName.trim().length > 160
  )
    return fieldError(
      "legalName",
      "Enter the full name shown on your document (2–160 characters).",
    );
  const type = z
    .enum(VERIFICATION_DOCUMENT_TYPES)
    .safeParse(data.get("documentType"));
  if (!type.success)
    return fieldError("documentType", "Choose an identity document type.");
  if (data.get("consent") !== "on")
    return fieldError("consent", "Confirm the declaration before submitting.");
  const document = acceptedFile(data, "document");
  if (!document)
    return fieldError(
      "document",
      "Choose a JPEG, PNG or PDF document up to 768 KB.",
    );
  const password = state.password;
  if (
    password &&
    !(await correctPassword(data.get("currentPassword"), password))
  )
    return fieldError("currentPassword", "Your current password is incorrect.");
  try {
    const bytes = Buffer.from(await document.arrayBuffer());
    const format = fileFormat(bytes);
    if (!format || format === "webp")
      return fieldError(
        "document",
        "Choose a valid JPEG, PNG or PDF document.",
      );
    if (format !== "pdf")
      await sharp(bytes, { limitInputPixels: 32_000_000, failOn: "error" })
        .resize(1, 1)
        .raw()
        .toBuffer();
  } catch {
    return fieldError(
      "document",
      "This document could not be read. Choose a different file.",
    );
  }
  if (getVendorSettingsState(token) !== state) return expired;
  if (state.password !== password) return stale();
  state.values.verification ??= {
    status: "submitted",
    legalName: legalName.trim(),
    documentType: type.data,
    submittedAt: new Date().toISOString(),
    reference: "KYC-" + randomUUID().slice(0, 8).toUpperCase(),
  };
  return saved();
}
