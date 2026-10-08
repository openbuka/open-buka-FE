import { DiscoveryPage } from "@/components/discovery/discovery-page";
import { pageMetadata } from "@/lib/metadata";
export const metadata = pageMetadata(
  "The OpenBuka edit.",
  "A closer look at some of our favourite local kitchens.",
  "/picks",
);
export default function Page() {
  return (
    <DiscoveryPage
      title="The OpenBuka edit."
      description="A closer look at some of our favourite local kitchens."
      eyebrow="HANDPICKED, WITH APPETITE"
      mode="picks"
    />
  );
}
