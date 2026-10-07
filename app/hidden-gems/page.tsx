import { DiscoveryPage } from "@/components/discovery/discovery-page";
import { pageMetadata } from "@/lib/metadata";
export const metadata = pageMetadata(
  "A little off the beaten plate.",
  "Small kitchens, big hearts and food that deserves a bigger audience. Come meet the neighbourhood favourites.",
  "/hidden-gems",
);
export default function Page() {
  return (
    <DiscoveryPage
      title="A little off the beaten plate."
      description="Small kitchens, big hearts and food that deserves a bigger audience. Come meet the neighbourhood favourites."
      eyebrow="SMALL PLACES. BIG FLAVOURS."
      mode="hidden"
    />
  );
}
