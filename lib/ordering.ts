import type { Business } from "@/types";

// Sample ordering is separate from a restaurant's unconfirmed opening hours
// and fulfilment services, so the preview never claims it is currently open.
export function canAddToBag(business: Business | undefined) {
  return Boolean(business && (business.demoOrdering || business.open));
}

export function supportsFulfilment(
  business: Business,
  method: "pickup" | "delivery",
) {
  return business.demoOrdering?.[method] ?? Boolean(business[method]);
}
