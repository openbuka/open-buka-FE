import type { VendorType } from "./vendor-auth-types";

export const weekdays = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export type StorefrontHours = {
  day: string;
  open: string;
  close: string;
  closed: boolean;
};
export type StorefrontSettings = {
  slug: string;
  version: number;
  published: boolean;
  story: string;
  city: string;
  neighbourhood: string;
  pickupAddress?: string;
  coverPhoto: string | null;
  hours: StorefrontHours[];
};
export type PublicStorefront = Pick<
  StorefrontSettings,
  | "slug"
  | "city"
  | "neighbourhood"
  | "pickupAddress"
  | "coverPhoto"
  | "story"
  | "hours"
> & {
  businessName: string;
  outletName: string;
  vendorType: VendorType;
  verified: boolean;
  open: boolean;
  menu: {
    id: string;
    name: string;
    category: string;
    description: string;
    price: number;
    photo: string | null;
    available: boolean;
  }[];
};

const outletTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Lagos",
  weekday: "long",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function withinOpeningHours(hours: StorefrontHours[], now = new Date()) {
  const parts = outletTime.formatToParts(now);
  const part = (type: string) => parts.find((p) => p.type === type)?.value;
  const index = hours.findIndex((h) => h.day === part("weekday"));
  if (index < 0) return false;
  const time = part("hour") + ":" + part("minute");
  const today = hours[index];
  const yesterday = hours[(index + 6) % 7];
  if (
    !yesterday.closed &&
    yesterday.open > yesterday.close &&
    time < yesterday.close
  )
    return true;
  if (today.closed) return false;
  if (today.open === today.close) return true;
  return time >= today.open && (today.open > today.close || time < today.close);
}
