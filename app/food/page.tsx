import { CategoryGrid } from "@/components/discovery/category-grid";
import { PageHeading } from "@/components/ui/common";
import { pageMetadata } from "@/lib/metadata";
export const metadata = pageMetadata(
  "Follow your craving",
  "Browse Nigerian food, grills, fresh bowls, pastries and more.",
  "/food",
);
export default function Page() {
  return (
    <div className="container page-content">
      <PageHeading
        eyebrow="THERE’S SOMETHING FOR EVERY APPETITE"
        title="What are you in the mood for?"
        description="A familiar favourite or a little adventure. Pick a craving and let’s find something good."
      />
      <CategoryGrid all />
    </div>
  );
}
