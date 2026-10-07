import Link from "next/link";
import { PageHeading } from "@/components/ui/common";
import { ContactForm } from "@/components/forms/forms";
import { pageMetadata } from "@/lib/metadata";
export const metadata = pageMetadata(
  "Get in touch",
  "Food questions, business ideas or a good place we should know about.",
  "/contact",
);
export default function Page() {
  return (
    <div className="container form-page">
      <div>
        <PageHeading
          eyebrow="GOOD CONVERSATIONS START SOMEWHERE"
          title="Pull up a chair."
          description="A question about OpenBuka, a kitchen we should know about or an idea worth sharing? There’s room at our table."
        />
        <div className="prose">
          <h3>A little help, right here.</h3>
          <p>
            Find answers about discovering food, saved places, the demo bag and
            business onboarding in our <Link href="/help">help centre</Link>.
          </p>
          <div id="social">
            <h3>Let’s stay connected.</h3>
            <p>
              Official Instagram, TikTok, Facebook and X links will appear here
              when OpenBuka’s channels launch. In the meantime, explore{" "}
              <Link href="/stories">Stories worth tasting</Link>.
            </p>
          </div>
        </div>
      </div>
      <div className="form-card">
        <h2>What’s on your mind?</h2>
        <p>Prepare a message to share when support opens.</p>
        <ContactForm />
      </div>
    </div>
  );
}
