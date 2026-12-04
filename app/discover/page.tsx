import { DiscoveryPage } from "@/components/discovery/discovery-page";
import { pageMetadata } from "@/lib/metadata";
export const metadata = pageMetadata(
  "Find good food nearby.",
  "Browse restaurants and home kitchens in your state. Search by dish, place or neighbourhood.",
  "/discover",
);
export default function Page() {
  return (
    <DiscoveryPage
      title="Find good food nearby."
      description="Browse restaurants and home kitchens in your state. Search by dish, place or neighbourhood."
      eyebrow="GO WHERE YOUR APPETITE TAKES YOU"
      mode="all"
    />
  );
}
