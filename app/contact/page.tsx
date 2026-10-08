import Link from "next/link";
import { PageHeading } from "@/components/ui/common";
import { ContactForm } from "@/components/forms/forms";
import { pageMetadata } from "@/lib/metadata";
import { SocialLinks } from "@/components/layout/social-links";
import { socialLinks } from "@/lib/social-links";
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
          title="Get in touch."
          description="Have a question about OpenBuka or a local kitchen you’d like to suggest? We’d like to hear from you."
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
              {socialLinks.some(({ href }) => href)
                ? "Follow OpenBuka for new kitchens, local favourites and food stories."
                : "Our social channels are coming soon. For now, explore our latest food stories."}
            </p>
            <SocialLinks />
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
