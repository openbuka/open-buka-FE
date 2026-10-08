import { DiscoveryPage } from "@/components/discovery/discovery-page";
import { pageMetadata } from "@/lib/metadata";
export const metadata = pageMetadata(
  "Food for every craving",
  "Browse dishes from local kitchens by regional cuisine, category and city.",
  "/food",
);
export default function Page() {
  return (
    <DiscoveryPage
      title="What are you in the mood for?"
      description="Browse dishes by regional cuisine, kitchen or city."
      eyebrow="FOLLOW YOUR CRAVING"
      mode="food"
    />
  );
}
