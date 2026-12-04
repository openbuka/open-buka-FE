import { DiscoveryPage } from "@/components/discovery/discovery-page";
import { pageMetadata } from "@/lib/metadata";
const title = "Your wishlist.";
const description = "Find the dishes and kitchens you’ve saved on this device.";
export const metadata = pageMetadata(title, description, "/saved");
export default function Page() {
  return (
    <DiscoveryPage
      title={title}
      description={description}
      eyebrow="YOUR LITTLE BLACK BOOK"
      mode="saved"
    />
  );
}
