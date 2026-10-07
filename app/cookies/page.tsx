import Link from "next/link";
import { PageHeading } from "@/components/ui/common";
import { StorageControls } from "@/components/forms/forms";
import { pageMetadata } from "@/lib/metadata";
export const metadata = pageMetadata(
  "Cookies and local storage",
  "How this preview remembers your city, saved places and food bag.",
  "/cookies",
);
export default function Page() {
  return (
    <div className="container page-content">
      <PageHeading
        eyebrow="THE USEFUL DETAILS"
        title="A few things your browser remembers."
        description="This frontend uses local storage for your experience. It does not set advertising or analytics cookies."
      />
      <div className="prose">
        <h2>Local storage</h2>
        <p>
          The key “openbuka-v1” holds your selected city, saved business
          identifiers and cart item quantities. It stays in your browser until
          you clear site data.
        </p>
        <h2>Clear your collection</h2>
        <p>
          You can clear saved places and your bag below, or remove all OpenBuka
          site storage in your browser settings.
        </p>
        <StorageControls />
        <p>
          Read more in <Link href="/privacy">Your privacy in this preview</Link>
          .
        </p>
      </div>
    </div>
  );
}
