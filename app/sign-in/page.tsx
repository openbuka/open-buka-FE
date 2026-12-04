import Link from "next/link";
import { Suspense } from "react";
import { ArrowUpRight } from "lucide-react";
import { PageHeading } from "@/components/ui/common";
import { Button } from "@/components/ui/button";
import { PageLoader } from "@/components/layout/page-loader";
import { FoodieSignInForm } from "@/components/forms/foodie-sign-in";
import styles from "@/components/forms/foodie-sign-in.module.css";
import {
  getFoodieSession,
  getPendingFoodieChallenge,
} from "@/lib/foodie-session";
import { pageMetadata } from "@/lib/metadata";
import { signOutFoodie } from "./actions";

export const metadata = pageMetadata(
  "Foodie sign in",
  "Sign in to OpenBuka with a one-time code sent to your email.",
  "/sign-in",
);

async function AccountCard() {
  const session = await getFoodieSession();
  if (session) {
    return (
      <>
        <h2>Your foodie account</h2>
        <p className={styles.address}>
          Signed in as <strong>{session.email}</strong>.
        </p>
        <div className="button-row">
          <Button asChild>
            <Link href="/saved">
              View your wishlist <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </Button>
          <form action={signOutFoodie}>
            <Button type="submit" variant="secondary">
              Sign out
            </Button>
          </form>
        </div>
      </>
    );
  }

  return (
    <>
      <FoodieSignInForm challenge={await getPendingFoodieChallenge()} />
      <p className={styles.vendorLink}>
        Here for your business?{" "}
        <Link className="text-link" href="/vendor/sign-in">
          Vendor sign in
        </Link>
      </p>
    </>
  );
}

export default function Page() {
  return (
    <div className="container form-page">
      <PageHeading
        eyebrow="FOODIE ACCOUNT"
        title="Welcome to OpenBuka."
        description="Save your favourite kitchens and explore food in your neighbourhood."
      />
      <div className="form-card">
        <Suspense fallback={<PageLoader compact label="Loading sign-in…" />}>
          <AccountCard />
        </Suspense>
      </div>
    </div>
  );
}
