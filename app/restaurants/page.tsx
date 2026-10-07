import { DiscoveryPage } from "@/components/discovery/discovery-page";
import { pageMetadata } from "@/lib/metadata";
export const metadata = pageMetadata(
  "Good kitchens. Great discoveries.",
  "From neighbourhood bukas to your new dinner spot. There’s a place for every appetite.",
  "/restaurants",
);
export default function Page() {
  return (
    <DiscoveryPage
      title="Good kitchens. Great discoveries."
      description="From neighbourhood bukas to your new dinner spot. There’s a place for every appetite."
      eyebrow="MEET YOUR NEXT FAVOURITE"
      mode="restaurants"
    />
  );
}
