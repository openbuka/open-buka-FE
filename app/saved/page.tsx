import { DiscoveryPage } from "@/components/discovery/discovery-page";
import { pageMetadata } from "@/lib/metadata";
export const metadata = pageMetadata(
  "Good finds, kept close.",
  "All the places you want to try, and the ones you already love. Your saved collection lives on this device.",
  "/saved",
);
export default function Page() {
  return (
    <DiscoveryPage
      title="Good finds, kept close."
      description="All the places you want to try, and the ones you already love. Your saved collection lives on this device."
      eyebrow="YOUR LITTLE BLACK BOOK"
      mode="saved"
    />
  );
}
