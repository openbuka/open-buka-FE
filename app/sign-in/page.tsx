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
        title="Make yourself at home."
        description="Save your discoveries, build your next meal and get to know the people behind the food."
      />
      <div className="form-card">
        <h2>Welcome to the first taste.</h2>
        <p>Good discoveries don’t need to wait.</p>
        <SignInForm />
      </div>
    </div>
  );
}
