import { DiscoveryPage } from "@/components/discovery/discovery-page";
import { pageMetadata } from "@/lib/metadata";
export const metadata = pageMetadata(
  "Your saved places.",
  "Keep the kitchens you’d like to come back to, all in one place. Saved on this device.",
  "/saved",
);
export default function Page() {
  return (
    <DiscoveryPage
      title="Your saved places."
      description="Keep the kitchens you’d like to come back to, all in one place. Saved on this device."
      eyebrow="YOUR LITTLE BLACK BOOK"
      mode="saved"
    />
  );
}
