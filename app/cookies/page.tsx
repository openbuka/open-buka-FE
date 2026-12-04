import Link from "next/link";
import { PageHeading } from "@/components/ui/common";
import { StorageControls } from "@/components/forms/forms";
import { pageMetadata } from "@/lib/metadata";
export const metadata = pageMetadata(
  "Cookies and local storage",
  "How this preview remembers your state, wishlist and food bag.",
  "/cookies",
);
export default function Page() {
  return (
    <div className="container page-content">
      <PageHeading
        eyebrow="THE USEFUL DETAILS"
        title="A few things your browser remembers."
        description="OpenBuka remembers your food preferences on this device and uses essential cookies for sign-in."
      />
      <div className="prose">
        <h2>Local storage</h2>
        <p>
          The key “openbuka-v1” holds your selected state, saved dish and
          business identifiers and cart item quantities. It stays in your
          browser until you clear site data.
        </p>
        <h2>Foodie sign-in</h2>
        <p>
          A temporary cookie remembers which address requested the email code.
          After verification, a separate cookie holds your session until it
          expires or you sign out from My account.
        </p>
        <h2>Vendor sign-in</h2>
        <p>
          Verification uses a temporary cookie for up to ten minutes. After
          verification, a session cookie keeps your preview workspace open for
          up to seven days. Signing out ends the session and clears the vendor
          cookies.
        </p>
        <h2>Clear your collection</h2>
        <p>
          You can clear your wishlist and bag below, or remove all OpenBuka site
          storage in your browser settings.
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
