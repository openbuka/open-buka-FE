import { PageHeading } from "@/components/ui/common";
import { SignInForm } from "@/components/forms/forms";
import { pageMetadata } from "@/lib/metadata";
export const metadata = pageMetadata(
  "Make yourself at home",
  "Explore the OpenBuka preview as a guest.",
  "/sign-in",
);
export default function Page() {
  return (
    <div className="container form-page">
      <PageHeading
        eyebrow="THERE’S ALWAYS SOMETHING GOOD"
        title="Welcome to OpenBuka."
        description="Save your favourite kitchens and explore food in your neighbourhood."
      />
      <div className="form-card">
        <h2>Explore as a guest.</h2>
        <p>Your saved places stay in this browser.</p>
        <SignInForm />
      </div>
    </div>
  );
}
