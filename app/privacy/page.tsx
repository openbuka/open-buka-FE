import { PageHeading } from "@/components/ui/common";
import { StorageControls } from "@/components/forms/forms";
import { pageMetadata } from "@/lib/metadata";
export const metadata = pageMetadata(
  "Your privacy in this preview",
  "What the OpenBuka frontend preview stores, and how to clear it.",
  "/privacy",
);
export default function Page() {
  return (
    <div className="container page-content">
      <PageHeading
        eyebrow="A LITTLE CLARITY"
        title="Your privacy in this preview."
        description="A plain-language explanation of how this demo handles your information."
      />
      <div className="prose">
        <h2>What stays in your browser</h2>
        <p>
          Your selected state, saved dish and business IDs and bag items are
          stored on this device using local storage. They are used to keep your
          experience consistent between visits. We do not use them to create an
          account.
        </p>
        <h2>Forms and checkout</h2>
        <p>
          Onboarding and contact form details stay in memory until you leave or
          refresh the page. You can choose to download a copy. This application
          does not send those forms to a server. The demo checkout does not
          submit an order, store an address or collect payment details.
        </p>
        <h2>Foodie sign-in</h2>
        <p>
          When you request a sign-in code, OpenBuka sends your email address to
          Supabase Auth to deliver the code and identify your account. After
          verification, an HTTP-only cookie keeps you signed in until you sign
          out or the session expires.
        </p>
        <h2>Vendor preview</h2>
        <p>
          Vendor sign-in uses a fictional email and an on-screen code. If you
          register a preview business, use a sample name. The server holds that
          name, your outlet choices and their availability in a temporary
          session. Signing out ends access to the session.
        </p>
        <h2>Photography, fonts and hosting</h2>
        <p>
          Photography and fonts are served from this website. The deployed
          hosting provider may maintain ordinary access logs. No analytics or
          advertising integrations are configured in the preview code.
        </p>
        <h2>Your choices</h2>
        <p>
          Clear your wishlist and bag below. You can remove all site data,
          including your state selection, in your browser settings.
        </p>
        <StorageControls />
        <h2>Before launch</h2>
        <p>
          A final privacy notice will need to identify the service operator, the
          actual data processing practices and contact channels before live
          ordering becomes available.
        </p>
      </div>
    </div>
  );
}
