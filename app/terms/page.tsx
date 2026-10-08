import Link from "next/link";
import { PageHeading } from "@/components/ui/common";
import { pageMetadata } from "@/lib/metadata";
export const metadata = pageMetadata(
  "About this preview",
  "The scope and limitations of the OpenBuka demonstration experience.",
  "/terms",
);
export default function Page() {
  return (
    <div className="container page-content">
      <PageHeading
        eyebrow="GOOD TO KNOW"
        title="About this preview."
        description="This is an interactive demonstration of the OpenBuka food discovery experience."
      />
      <div className="prose">
        <h2>Illustrative content</h2>
        <p>
          Business names, menus, prices, ratings, reviews, verification badges,
          availability and distances demonstrate the product. They are not
          claims about real businesses. Sourced directory profiles, such as
          Ravins Place, are identified by their linked sources and do not offer
          checkout. Photography is credited separately.
        </p>
        <h2>No live orders or accounts</h2>
        <p>
          The bag and checkout are demonstrations. No order is sent, no money is
          charged and no delivery is arranged. Guest access is not
          authentication, and preparing a business application does not create a
          vendor account.
        </p>
        <h2>Before a live service</h2>
        <p>
          Final customer and business terms, fees, refunds, delivery policies
          and contact information will need to be published before OpenBuka
          accepts real transactions.
        </p>
        <h2>Privacy and questions</h2>
        <p>
          See <Link href="/privacy">the preview privacy information</Link> for
          browser storage details, or visit{" "}
          <Link href="/help">the help centre</Link>.
        </p>
      </div>
    </div>
  );
}
