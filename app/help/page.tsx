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
        "Choose Abuja or Lagos in the navigation, then search by food, business, chef or neighbourhood. Use filters to narrow by budget, rating, distance, availability and business type. Distances in this preview are illustrative.",
      ],
      [
        "How do saved places work?",
        "Tap the heart on a business card. Your collection is saved in this browser and is available from Saved places. Clearing browser storage removes it.",
      ],
      [
        "Why am I seeing no results?",
        "Try removing a category or filter, choosing another city, or searching for a broader craving. Every no-results screen includes a way to reset your choices.",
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
        "Visit Join OpenBuka to prepare an application. The preview lets you download a copy of your details; live registration and business accounts are not connected yet.",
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
        title="Let’s find your answer."
        description="A few useful things to know before your next discovery."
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
          Still curious? Get in touch
        </Link>
      </div>
    </div>
  );
}
