import { CompactVendor } from "@/components/businesses/compact-vendor";
import { chefs, businesses } from "@/data/catalog";
import { PageHeading, Photo } from "@/components/ui/common";
import { pageMetadata } from "@/lib/metadata";
export const metadata = pageMetadata(
  "People behind the food",
  "Meet the cooks and food entrepreneurs behind your next favourite meal.",
  "/chefs",
);
export default function Page() {
  return (
    <div className="container page-content">
      <PageHeading
        eyebrow="PASSION IS THE FIRST INGREDIENT"
        title="Meet the people behind your food."
        description="Family recipes. Fresh perspectives. A little courage and a lot of care. Every kitchen starts with a person."
      />
      <p className="page-note">
        Meet our illustrative chef profiles. Photography represents their craft,
        not the named individuals.
      </p>
      <div className="chef-grid">
        {chefs.map((c) => (
          <article className="chef-card" key={c.name}>
            <Photo
              name={c.image}
              alt={`Food and craft inspiration for ${c.name}’s example profile`}
            />
            <p className="eyebrow">{c.specialty}</p>
            <h2>{c.name}</h2>
            <blockquote>“{c.quote}”</blockquote>
            <CompactVendor
              business={businesses.find((b) => b.slug === c.businessSlug)!}
            />
          </article>
        ))}
      </div>
    </div>
  );
}
