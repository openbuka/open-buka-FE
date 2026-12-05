import type { VendorOrder } from "@/lib/vendor-orders";
import type { OrderMenuItem } from "@/lib/vendor-menu";
import type { VendorStoreReview } from "@/lib/vendor-reviews";
import type { VendorSettings } from "@/lib/vendor-settings";
import type { AnalyticsDay } from "@/lib/vendor-analytics";
import type {
  VendorRole,
  VendorTeamMember,
  VendorWorkspace,
} from "@/lib/vendor-auth-types";

export type DashboardVendor = {
  settings: VendorSettings;
  displayName: string | null;
  email: string;
  businessName: string;
  outletName: string;
  outletOpen: boolean;
  isNewBusiness: boolean;
  selectedWorkspaceId: string;
  preferredWorkspaceId: string | null;
  role: VendorRole;
  orders: VendorOrder[];
  menuItems: OrderMenuItem[];
  analyticsDays: AnalyticsDay[];
  reviews: VendorStoreReview[];
  teamMembers: VendorTeamMember[];
  workspaces: VendorWorkspace[];
};
