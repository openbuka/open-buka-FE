import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PageHeading, Photo } from "@/components/ui/common";
import { pageMetadata } from "@/lib/metadata";
export const metadata = pageMetadata(
  "Good food deserves to be found",
  "Why we are building OpenBuka: food, people, discovery and a place for every kitchen.",
  "/about",
);
export default function Page() {
  return (
    <div className="container page-content">
      <PageHeading
        eyebrow="GOOD FOOD. GOOD PEOPLE. MORE DISCOVERY."
        title="Good food shouldn’t be hard to find."
        description="There’s something special cooking in every neighbourhood. OpenBuka exists to help more people find it."
      />
      <Photo
        name="chef"
        alt="A Nigerian street cook tending a pot of jollof rice"
        className="about-photo"
        sizes="100vw"
      />
      <div className="prose">
        <h2>More than the meal.</h2>
        <p>
          Food is how we welcome people, mark a moment and feel at home. It is a
          family recipe passed down, a first customer at a new kitchen, an
          unexpected discovery on an ordinary afternoon.
        </p>
        <p>
          We’re building OpenBuka to make those discoveries easier. A place to
          find the local buka, the home chef, the bakery around the corner and
          the restaurant you’ve been meaning to try.
        </p>
        <h2>A bigger table.</h2>
        <p>
          Great cooking does not need a big storefront. We want smaller food
          businesses to have a place to tell their story, show what they make
          and reach the people who will love it.
        </p>
        <h2>Start with curiosity.</h2>
        <p>
          This first frontend preview brings that idea to life through
          illustrative kitchens in Abuja and Lagos. Explore a craving, meet a
          cook, save a place, or let us surprise you.
        </p>
        <div className="button-row">
          <Link href="/discover" className="button">
            Find something good
            <ArrowUpRight size={17} />
          </Link>
          <Link href="/business" className="text-link">
            Bring your kitchen to the table
            <ArrowUpRight size={17} />
          </Link>
        </div>
      </div>
    </div>
  );
}
