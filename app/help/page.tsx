import Link from "next/link";
import { PageHeading } from "@/components/ui/common";
import { pageMetadata } from "@/lib/metadata";
export const metadata = pageMetadata(
  "A little help",
  "Answers to your questions about discovering food and using OpenBuka.",
  "/help",
);
const groups = [
  {
    id: "discovery",
    title: "Finding something good",
    questions: [
      [
        "What is OpenBuka?",
        "A food discovery platform for restaurants, local bukas, home kitchens, chefs, bakeries and more. Explore the food, the stories and the people behind them.",
      ],
      [
        "How do I find food near me?",
        "Choose your state in the navigation, then search by food, business, chef or neighbourhood. Use filters to narrow by budget, rating, distance, availability and business type. Distances in this preview are illustrative.",
      ],
      [
        "How does my wishlist work?",
        "Tap the heart on a dish or kitchen to add it to your wishlist. Tap it again to remove it. Your wishlist is saved in this browser.",
      ],
      [
        "Why am I seeing no results?",
        "Try another state, remove a category or filter, or search for a broader craving. If your state has no listings yet, choose Browse all states.",
      ],
    ],
  },
  {
    id: "ordering",
    title: "Your food bag",
    questions: [
      [
        "Can I place a real order?",
        "This is a frontend preview with fictional businesses and menus. You can add food, adjust quantities and try a demo checkout. No orders are sent and no payments are taken.",
      ],
      [
        "Can I mix different kitchens?",
        "Yes, within the same city. Demo delivery is calculated per kitchen, and delivery or pickup options depend on what all selected kitchens support. Items from a closed kitchen need to be removed before checkout.",
      ],
      [
        "Where are ingredient and allergen details?",
        "These menus are illustrative. Before a real launch, each kitchen will need to provide accurate ingredient and allergen information. Do not use this preview to make dietary decisions.",
      ],
    ],
  },
  {
    id: "businesses",
    title: "For food businesses",
    questions: [
      [
        "Who can join?",
        "Restaurants, bukas, home kitchens, independent chefs, bakeries, caterers, food trucks and drinks businesses all have a place here.",
      ],
      [
        "How do I get started?",
        "Choose Join OpenBuka, select your business type and role, then follow the email verification steps to open your preview workspace. Returning vendors can use Business login.",
      ],
      [
        "What does verified mean in the preview?",
        "The badge shows where a verification status will appear. All current profiles and verification states are examples, not completed checks of real businesses.",
      ],
      [
        "Are there fees?",
        "Commercial terms and fees have not been configured for this preview. They will need to be published before live onboarding opens.",
      ],
    ],
  },
];
export default function Page() {
  return (
    <div className="container page-content">
      <PageHeading
        eyebrow="A LITTLE HELP GOES A LONG WAY"
        title="How can we help?"
        description="Find answers about searching, your wishlist and using OpenBuka."
      />
      <div className="prose">
        {groups.map((g) => (
          <section className="faq-group" id={g.id} key={g.id}>
            <h2>{g.title}</h2>
            {g.questions.map(([q, a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </section>
        ))}
        <Link href="/contact" className="button">
          Contact us
        </Link>
      </div>
    </div>
  );
}
