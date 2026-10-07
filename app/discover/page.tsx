import { DiscoveryPage } from "@/components/discovery/discovery-page";
import { pageMetadata } from "@/lib/metadata";
export const metadata = pageMetadata(
  "Discover your next favourite.",
  "Food, places and people worth knowing. Start with a craving and see where it takes you.",
  "/discover",
);
export default function Page() {
  return (
    <DiscoveryPage
      title="Discover your next favourite."
      description="Food, places and people worth knowing. Start with a craving and see where it takes you."
      eyebrow="GO WHERE YOUR APPETITE TAKES YOU"
      mode="all"
    />
  );
}
