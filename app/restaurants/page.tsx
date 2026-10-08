import { DiscoveryPage } from "@/components/discovery/discovery-page";
import { pageMetadata } from "@/lib/metadata";
export const metadata = pageMetadata(
  "Restaurants & local kitchens.",
  "Find a place for lunch, a family meal or your next evening out.",
  "/restaurants",
);
export default function Page() {
  return (
    <DiscoveryPage
      title="Restaurants & local kitchens."
      description="Find a place for lunch, a family meal or your next evening out."
      eyebrow="MEET YOUR NEXT FAVOURITE"
      mode="restaurants"
    />
  );
}
