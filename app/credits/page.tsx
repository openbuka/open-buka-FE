import { PageHeading } from "@/components/ui/common";
import { pageMetadata } from "@/lib/metadata";
export const metadata = pageMetadata(
  "Photography credits",
  "The real photography behind the OpenBuka preview.",
  "/credits",
);
const sources = [
  [
    "Jollof rice and grilled skewers — Keesha’s Kitchen",
    "https://www.pexels.com/photo/rice-with-fish-and-vegetables-on-a-serving-dish-13915043/",
  ],
  [
    "Nigerian street cook",
    "https://www.pexels.com/photo/street-vendor-cooking-traditional-jollof-rice-34772940/",
  ],
  [
    "Nigerian soup and swallow",
    "https://unsplash.com/photos/1604329760661-e71dc83f8f26",
  ],
];
export default function Page() {
  return (
    <div className="container page-content">
      <PageHeading
        eyebrow="REAL PHOTOGRAPHY. REAL APPETITE."
        title="Behind the pictures."
        description="Demo kitchens use illustrative photography from Unsplash and Pexels. Ravins Place features photos from its public restaurant gallery."
      />
      <div className="prose">
        <h2>Featured photography</h2>
        <ul>
          {sources.slice(0, 2).map(([name, url]) => (
            <li key={name}>
              <a href={url} target="_blank" rel="noreferrer">
                {name}
              </a>
            </li>
          ))}
        </ul>
        <h2>Ravins Place</h2>
        <p>
          Dining room, rice and tea photographs are from the{" "}
          <a
            href="https://restaurantguru.com/Ravins-Place-Abuja"
            target="_blank"
            rel="noreferrer"
          >
            Ravins Place gallery on Restaurant Guru
          </a>
          . Original photo attribution is retained.
        </p>
        <h2>Supporting food photography</h2>
        <p>
          Grills, breads, vegetables, burgers, drinks, dining, breakfast,
          desserts, chicken and soup photography is supplied by{" "}
          <a
            href="https://unsplash.com/license"
            target="_blank"
            rel="noreferrer"
          >
            Unsplash under its free image licence
          </a>
          . Asset source URLs are recorded in our{" "}
          <a href="/images/manifest.json" target="_blank" rel="noreferrer">
            image manifest
          </a>
          .
        </p>
        <h2>Our design foundations</h2>
        <p>
          Colour and typography follow the supplied OpenBuka Figma design
          system: Space Grotesk, cream, ink and OpenBuka orange. Interface icons
          are from Lucide.
        </p>
      </div>
    </div>
  );
}
