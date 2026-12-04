import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { listPublishedStorefronts } from "@/lib/vendor-identity";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Compass,
  MoveUpRight,
} from "lucide-react";
import { stories } from "@/data/catalog";
import { Photo, SectionHeading } from "@/components/ui/common";
import { CityCollection } from "@/components/businesses/city-collection";
import { CategoryGrid } from "@/components/discovery/category-grid";
import {
  HeroActions,
  HeroSearch,
  OpenKitchensLink,
} from "@/components/discovery/hero-search";
import { KitchenSlider } from "@/components/discovery/kitchen-slider";
import { HeroExperience } from "@/components/discovery/hero-experience";
import { SurpriseMe } from "@/components/discovery/surprise-me";
import { StoryCard } from "@/components/stories/story-card";
import { AppDownloads } from "@/components/marketing/app-downloads";
import { ScrollReveal } from "@/components/ui/scroll-reveal";
import { pageMetadata } from "@/lib/metadata";
export const metadata = pageMetadata(
  "There’s always something good to discover",
  "Discover food, chefs and food businesses worth knowing. Find your next favourite with OpenBuka.",
  "/",
);
async function OpenKitchens() {
  await io();
  const openByState: Record<string, number> = {};
  for (const kitchen of listPublishedStorefronts()) {
    if (kitchen.open)
      openByState[kitchen.city] = (openByState[kitchen.city] ?? 0) + 1;
  }
  return <OpenKitchensLink published={openByState} />;
}

export default function Home() {
  return (
    <ScrollReveal>
      <HeroExperience>
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="hero-kicker" data-hero-enter>
              <Compass size={15} aria-hidden="true" />
              Good food. Great finds.
            </p>
            <h1>
              <span className="hero-title-line" data-hero-enter>
                Find your next
              </span>{" "}
              <span className="hero-title-line hero-favourite" data-hero-enter>
                favourite.
                <svg
                  className="hero-underline"
                  viewBox="0 0 330 18"
                  fill="none"
                  aria-hidden="true"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M3 12C82 2 205 2 326 8M34 16C126 9 230 9 298 13"
                    pathLength="1"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>
            <p className="hero-description" data-hero-enter>
              Restaurants, home kitchens and neighbourhood favourites. Good food
              is closer than you think.
            </p>
            <HeroActions />
          </div>
          <div className="hero-scene">
            <KitchenSlider />
          </div>
        </div>
        <section className="hero-search-shelf" aria-label="Find food near you">
          <div className="container">
            <HeroSearch
              openKitchens={
                <Suspense fallback={<OpenKitchensLink />}>
                  <OpenKitchens />
                </Suspense>
              }
            />
          </div>
        </section>
      </HeroExperience>
      <section className="section container">
        <SectionHeading
          title="What sounds good?"
          href="/food"
          link="All cravings"
        />
        <CategoryGrid />
      </section>
      <section className="section container trending-section">
        <SectionHeading
          title="Worth a visit."
          href="/discover?trending=true"
          link="Browse places"
        />
        <CityCollection />
      </section>
      <section className="picks-section">
        <div className="container">
          <SectionHeading
            title="The OpenBuka edit."
            description="Two kitchens to make a little time for."
            href="/picks"
            link="All OpenBuka Picks"
          />
          <div className="picks-grid" data-reveal-group>
            <Link
              className="pick-feature"
              href="/business/the-suya-yard"
              data-reveal
            >
              <Photo
                name="grills"
                alt="Richly seasoned meat, grilled and served for sharing"
                sizes="(max-width: 760px) 100vw, 65vw"
              />
              <div className="pick-feature-copy">
                <h3>
                  An evening at
                  <br />
                  The Suya Yard.
                </h3>
                <div>
                  <p>Grills · Garki, Abuja</p>
                  <span className="round-link">
                    <ArrowUpRight size={25} />
                  </span>
                </div>
              </div>
            </Link>
            <div className="pick-side" data-reveal>
              <Photo
                name="healthy"
                alt="A vibrant garden bowl of fresh vegetables"
              />
              <div className="pick-side-copy">
                <h3>The Green Bowl</h3>
                <p>
                  Seasonal vegetables, fresh grains and house dressings. A
                  lighter lunch in Jabi.
                </p>
                <Link href="/business/the-green-bowl" className="text-link">
                  Explore the menu
                  <ArrowUpRight size={17} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className="section container">
        <SectionHeading
          title="Neighbourhood finds."
          description="A few smaller kitchens you might have walked past."
          href="/hidden-gems"
          link="Find hidden gems"
        />
        <CityCollection hidden />
      </section>
      <section className="section container surprise-section" data-reveal>
        <SurpriseMe />
      </section>
      <section className="section container">
        <SectionHeading
          title="From our neighbourhoods."
          description="Food traditions, familiar faces and places worth knowing."
          href="/stories"
          link="All stories"
        />
        <div className="stories-grid stories-editorial" data-reveal-group>
          {stories.map((s, index) => (
            <StoryCard
              key={s.slug}
              story={s}
              variant={index === 0 ? "featured" : "compact"}
            />
          ))}
        </div>
      </section>
      <AppDownloads />
      <section className="business-banner">
        <div className="container business-banner-grid" data-reveal>
          <div>
            <h2>
              Make room for
              <br />
              new regulars.
            </h2>
            <p>
              Bring your kitchen to OpenBuka. Help more people find your food,
              get to know your story and come back for more.
            </p>
            <div className="button-row">
              <Link href="/vendor/sign-up" className="button">
                Join OpenBuka
                <ArrowUpRight size={18} />
              </Link>
              <Link href="/business" className="text-link">
                See how it works
                <ArrowRight size={17} />
              </Link>
            </div>
          </div>
          <div className="business-benefits">
            <div>
              <Compass />
              <h3>Get discovered.</h3>
              <p>Meet people already looking for their next favourite.</p>
            </div>
            <div>
              <BadgeCheck />
              <h3>Make it your own.</h3>
              <p>Give your food a home and your story a place to grow.</p>
            </div>
            <div>
              <MoveUpRight />
              <h3>Grow from here.</h3>
              <p>Turn a first taste into a lasting customer relationship.</p>
            </div>
          </div>
        </div>
      </section>
    </ScrollReveal>
  );
}
