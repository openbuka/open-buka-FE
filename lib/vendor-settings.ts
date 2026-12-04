import type { CountryCode } from "libphonenumber-js/min";

export const SETTINGS_UPLOAD_MAX_BYTES = 768 * 1024;
export const VERIFICATION_DOCUMENT_TYPES = [
  "National ID",
  "Passport",
  "Driver’s licence",
] as const;
export const PROFILE_GENDERS = [
  "",
  "Male",
  "Female",
  "Non-binary",
  "Prefer not to say",
] as const;

export type VendorProfile = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  phoneCountry?: CountryCode;
  gender: (typeof PROFILE_GENDERS)[number];
  taxId: string;
  taxCountry: string;
  address: string;
};

export type NotificationPreferences = {
  newOrders: boolean;
  preparingOrders: boolean;
  readyOrders: boolean;
  notificationSound: boolean;
};

export type VerificationSubmission = {
  status: "submitted" | "verified";
  legalName: string;
  documentType: (typeof VERIFICATION_DOCUMENT_TYPES)[number];
  submittedAt: string;
  reference: string;
};

export type VendorSettings = {
  accountId: string;
  profile: VendorProfile;
  profileVersion: number;
  photo: string | null;
  useDefaultAvatar: boolean;
  photoVersion: number;
  hasPassword: boolean;
  notifications: NotificationPreferences;
  notificationsVersion: number;
  verification: VerificationSubmission | null;
};

export type SettingsActionResult =
  | { ok: true }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };
