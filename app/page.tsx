import Link from "next/link";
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
import { SearchBar } from "@/components/discovery/search-bar";
import { SurpriseMe } from "@/components/discovery/surprise-me";
import { StoryCard } from "@/components/stories/story-card";
import { pageMetadata } from "@/lib/metadata";
export const metadata = pageMetadata(
  "There’s always something good to discover",
  "Discover food, chefs and food businesses worth knowing. Find your next favourite with OpenBuka.",
  "/",
);
export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <h1>
              Find your next
              <br />
              <span>favourite.</span>
            </h1>
            <p className="hero-description">
              Restaurants, home kitchens and neighbourhood favourites. Good food
              is closer than you think.
            </p>
            <Link className="button hero-cta" href="/discover">
              Explore food <ArrowRight size={20} />
            </Link>
          </div>
          <div className="hero-visual">
            <Photo
              name="jollof"
              alt="An inviting plate of Nigerian jollof rice, ready to share"
              className="hero-photo"
              priority
              sizes="(max-width: 760px) 100vw, 50vw"
            />
            <div className="photo-caption">
              <div>
                <h3>Mama T’s Kitchen</h3>
                <p>Wuse 2, Abuja</p>
              </div>
              <Link
                href="/business/mama-ts-kitchen"
                aria-label="Discover Mama T’s Kitchen"
              >
                <ArrowUpRight size={25} />
              </Link>
            </div>
          </div>
          <div className="hero-search-shelf">
            <SearchBar hero />
          </div>
        </div>
      </section>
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
          <div className="picks-grid">
            <Link className="pick-feature" href="/business/the-suya-yard">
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
            <div className="pick-side">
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
          title="A local tip."
          description="A few smaller kitchens you might have walked past."
          href="/hidden-gems"
          link="Find hidden gems"
        />
        <CityCollection hidden />
      </section>
      <section className="section container surprise-section">
        <SurpriseMe />
      </section>
      <section className="people-section container">
        <div className="people-photo">
          <Photo
            name="chef"
            alt="A street cook in a green apron preparing food on an outdoor griddle"
            sizes="(max-width: 760px) 100vw, 50vw"
          />
        </div>
        <div className="people-copy">
          <h2>
            Meet the people
            <br />
            behind your plate.
          </h2>
          <p>
            Get to know the cooks, bakers and food business owners making our
            neighbourhoods taste like home.
          </p>
          <Link href="/chefs" className="text-link">
            Meet the cooks
            <ArrowUpRight size={19} />
          </Link>
        </div>
      </section>
      <section className="section container">
        <SectionHeading
          title="Stories worth tasting."
          href="/stories"
          link="All stories"
        />
        <div className="stories-grid">
          {stories.map((s) => (
            <StoryCard key={s.slug} story={s} />
          ))}
        </div>
      </section>
      <section className="business-banner">
        <div className="container business-banner-grid">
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
              <Link href="/business/join" className="button">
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
    </>
  );
}
