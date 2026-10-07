import { DiscoveryPage } from "@/components/discovery/discovery-page";
import { pageMetadata } from "@/lib/metadata";
export const metadata = pageMetadata(
  "The OpenBuka edit.",
  "Food worth leaving home for. A considered collection of places with a little something special.",
  "/picks",
);
export default function Page() {
  return (
    <DiscoveryPage
      title="The OpenBuka edit."
      description="Food worth leaving home for. A considered collection of places with a little something special."
      eyebrow="HANDPICKED, WITH APPETITE"
      mode="picks"
    />
  );
}
