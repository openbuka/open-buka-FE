import Link from "next/link";
import { ArrowUpRight, Compass, Users, Store, TrendingUp } from "lucide-react";
import { Photo, SectionHeading } from "@/components/ui/common";
import { pageMetadata } from "@/lib/metadata";
import { FinalCTA } from "@/components/layout/footer";
export const metadata = pageMetadata(
  "Your food deserves to be discovered",
  "A home for restaurants, bukas, home kitchens, chefs and every kind of food business.",
  "/business",
);
const types = [
  ["Restaurant", "restaurant", "restaurant"],
  ["Buka", "egusi", "buka"],
  ["Home kitchen", "jollof", "home-kitchen"],
  ["Chef", "chef", "chef"],
  ["Bakery", "pastries", "bakery"],
  ["Caterer", "chicken", "caterer"],
  ["Food truck", "burger", "food-truck"],
  ["Drinks", "drinks", "drinks"],
];
export default function Page() {
  return (
    <>
      <section className="business-landing-hero">
        <div className="container business-landing-grid">
          <div>
            <h1>
              Your food deserves
              <br />
              to be discovered.
            </h1>
            <p className="lead">
              You bring the food. We help more people find it. OpenBuka gives
              food businesses a place to tell their story, meet new customers
              and grow.
            </p>
            <div className="button-row">
              <Link href="/vendor/sign-up" className="button">
                Join OpenBuka
                <ArrowUpRight size={18} />
              </Link>
              <a href="#how-it-works" className="text-link">
                See how it works
                <ArrowUpRight size={17} />
              </a>
              <Link href="/vendor/sign-in" className="text-link">
                Vendor sign in
              </Link>
            </div>
          </div>
          <Photo
            name="chef"
            alt="A Nigerian cook preparing a large pot of jollof rice"
            priority
          />
        </div>
      </section>
      <section className="section container" id="benefits">
        <SectionHeading
          eyebrow="GOOD FOOD IS YOUR THING. DISCOVERY IS OURS."
          title="More room for your business to grow."
        />
        <div className="benefit-grid">
          {[
            {
              Icon: Compass,
              title: "Get discovered",
              text: "Put your food in front of people actively looking for their next good meal.",
            },
            {
              Icon: Users,
              title: "Get customers",
              text: "Make it easy to move from a first discovery to an order and a return visit.",
            },
            {
              Icon: Store,
              title: "Build your brand",
              text: "Tell your story, share your menu and create a presence people remember.",
            },
            {
              Icon: TrendingUp,
              title: "Grow your business",
              text: "Reach food lovers beyond your immediate neighbourhood, one new favourite at a time.",
            },
          ].map(({ Icon, title, text }) => (
            <div key={title}>
              <Icon size={28} />
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="soft-section">
        <div className="container section" id="how-it-works">
          <SectionHeading
            eyebrow="YOUR NEXT CHAPTER, IN THREE STEPS"
            title="A good place to start."
          />
          <div className="steps-grid">
            {[
              [
                "01",
                "Tell us about your kitchen.",
                "Choose your business type and role, then enter your business name to set up a vendor workspace.",
              ],
              [
                "02",
                "Make your place your own.",
                "Add dishes and photos in your menu, then publish your kitchen’s story and opening hours on your storefront.",
              ],
              [
                "03",
                "Meet your next regular.",
                "Help food lovers discover your kitchen, save it and come back for more.",
              ],
            ].map(([number, title, text]) => (
              <div key={number}>
                <span className="step-number">{number}</span>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="section container">
        <SectionHeading
          eyebrow="EVERY KIND OF GOOD FOOD BELONGS"
          title="Whatever you cook, there’s a place for you here."
        />
        <div className="category-grid all-categories">
          {types.map(([name, image, type]) => (
            <Link
              href={`/business/join?type=${type}`}
              className="category-card"
              key={name}
            >
              <Photo name={image} alt={name} />
              <div>
                <h3>{name}</h3>
                <ArrowUpRight size={16} />
              </div>
            </Link>
          ))}
        </div>
      </section>
      <FinalCTA />
    </>
  );
}
