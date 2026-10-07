import Link from "next/link";
import { PageHeading } from "@/components/ui/common";
import { pageMetadata } from "@/lib/metadata";
export const metadata = pageMetadata(
  "Build something worth discovering",
  "Help shape the next chapter of food discovery in Nigeria.",
  "/careers",
);
export default function Page() {
  return (
    <div className="container page-content">
      <PageHeading
        eyebrow="CURIOUS PEOPLE WELCOME"
        title="Build something worth discovering."
        description="We’re bringing food, people and possibility a little closer together."
      />
      <div className="prose">
        <h2>A place for care and curiosity.</h2>
        <p>
          OpenBuka is being built around thoughtful product design, useful
          technology and a real interest in the businesses feeding our cities.
        </p>
        <h2>Our next chapter is taking shape.</h2>
        <p>
          There are no published vacancies in this preview. When roles open,
          you’ll find the team, responsibilities and application details here.
        </p>
        <Link href="/contact" className="button">
          Introduce yourself
        </Link>
      </div>
    </div>
  );
}
