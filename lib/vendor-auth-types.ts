export const PREVIEW_EMAIL = "vendor@example.test";
export const PREVIEW_CODE = "246810";

export const VENDOR_TYPES = {
  restaurant: "Restaurants",
  "home-cook": "Home cooks",
  "soup-vendor": "Soup vendors",
  caterer: "Caterers",
  "food-brand": "Food brands",
} as const;
export type VendorType = keyof typeof VENDOR_TYPES;

export const VENDOR_ROLES = {
  management: "Management",
  waiter: "Waiter",
  "order-desk": "Order desk",
  kitchen: "Kitchen",
  catalogue: "Catalogue",
  finance: "Finance",
} as const;
export type VendorRole = keyof typeof VENDOR_ROLES;

export type VendorTeamMember = {
  id: string;
  name: string;
  email: string;
  role: VendorRole;
  isCurrentUser: boolean;
  version: number;
};

export type TeamActionResult =
  | { ok: true; memberId: string }
  | {
      ok: false;
      error: string;
      fieldErrors?: Partial<Record<"name" | "email" | "role", string>>;
    };

export type VendorWorkspace = {
  id: string;
  businessName: string;
  outletName: string;
  role: VendorRole;
};

const previewBusinesses: Record<VendorType, string> = {
  restaurant: "Mama’s Kitchen",
  "home-cook": "Amaka’s Table",
  "soup-vendor": "The Soup Kitchen",
  caterer: "Gather by Funmi",
  "food-brand": "Zobo Social",
};

export function getPreviewWorkspaces(type: VendorType): VendorWorkspace[] {
  const businessName = previewBusinesses[type];
  const main: VendorWorkspace = {
    id: `${type}-wuse`,
    businessName,
    outletName: "Wuse 2",
    role: "management",
  };
  return type === "restaurant"
    ? [
        main,
        {
          id: "restaurant-gwarinpa",
          businessName,
          outletName: "Gwarinpa",
          role: "order-desk",
        },
      ]
    : [main];
}

export type VendorAuthState = {
  error?: string;
  fieldErrors?: Partial<
    Record<"email" | "businessName" | "vendorType" | "role" | "code", string>
  >;
  challengeId?: string;
  delivery?: "preview" | "email";
  resendAt?: number;
};
