import { DiscoveryPage } from "@/components/discovery/discovery-page";
import { pageMetadata } from "@/lib/metadata";
export const metadata = pageMetadata(
  "Neighbourhood finds.",
  "Small kitchens, family recipes and a few places you might have walked past.",
  "/hidden-gems",
);
export default function Page() {
  return (
    <DiscoveryPage
      title="Neighbourhood finds."
      description="Small kitchens, family recipes and a few places you might have walked past."
      eyebrow="SMALL PLACES. BIG FLAVOURS."
      mode="hidden"
    />
  );
}
