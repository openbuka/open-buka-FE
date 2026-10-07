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
          Your selected city, saved business IDs and bag items are stored on
          this device using local storage. They are used to keep your experience
          consistent between visits. We do not use them to create an account.
        </p>
        <h2>Forms and checkout</h2>
        <p>
          Onboarding and contact form details stay in memory until you leave or
          refresh the page. You can choose to download a copy. This application
          does not send those forms to a server. The demo checkout does not
          submit an order, store an address or collect payment details.
        </p>
        <h2>Photography, fonts and hosting</h2>
        <p>
          Photography and fonts are served from this website. The deployed
          hosting provider may maintain ordinary access logs. No analytics or
          advertising integrations are configured in the preview code.
        </p>
        <h2>Your choices</h2>
        <p>
          Clear your saved places and bag below. You can remove all site data,
          including your city selection, in your browser settings.
        </p>
        <StorageControls />
        <h2>Before launch</h2>
        <p>
          A final privacy notice will need to identify the service operator, the
          actual data processing practices and contact channels before live
          accounts or orders become available.
        </p>
      </div>
    </div>
  );
}
