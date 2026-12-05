import type { VendorType } from "./vendor-auth-types";

export const applicationStatusLabels = {
  submitted: "Submitted",
  in_review: "In review",
  approved: "Approved",
  declined: "Declined",
} as const;

export type ApplicationStatus = keyof typeof applicationStatusLabels;
export type AdminReviewAction = Exclude<ApplicationStatus, "submitted">;
export type AdminActivityFilter = "all" | AdminReviewAction;
export type VendorApplicationReview = {
  status: ApplicationStatus;
  note: string;
};
export type AdminApplication = VendorApplicationReview & {
  id: string;
  businessName: string;
  outletName: string;
  vendorType: VendorType;
  submittedAt: string | null;
  reviewedAt: string | null;
  reviewedBy: string | null;
};
export type AdminActivity = {
  id: string;
  applicationId: string;
  businessName: string;
  fromStatus: ApplicationStatus;
  toStatus: AdminReviewAction;
  actor: string;
  note: string;
  createdAt: string;
};
