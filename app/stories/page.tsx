import { PageHeading } from "@/components/ui/common";
import { StoryCard } from "@/components/stories/story-card";
import { stories } from "@/data/catalog";
import { pageMetadata } from "@/lib/metadata";
export const metadata = pageMetadata(
  "Stories worth tasting",
  "Food, people and the things that bring us together. Read OpenBuka Stories.",
  "/stories",
);
export default function Page() {
  return (
    <div className="container page-content">
      <PageHeading
        eyebrow="FROM OUR TABLE TO YOURS"
        title="Stories worth tasting."
        description="The places that feed us. The people who make them. And the little things that make a meal mean more."
      />
      <p className="page-note">
        An illustrative first edition of OpenBuka Stories.
      </p>
      <div className="stories-grid">
        {stories.map((s) => (
          <StoryCard key={s.slug} story={s} />
        ))}
      </div>
    </div>
  );
}
