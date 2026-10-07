import { PageHeading } from "@/components/ui/common";
import { JoinForm } from "@/components/forms/forms";
import { pageMetadata } from "@/lib/metadata";
import { Suspense } from "react";
export const metadata = pageMetadata(
  "Join OpenBuka",
  "Introduce your kitchen and get ready for a new chapter of discovery.",
  "/business/join",
);
export default function Page() {
  return (
    <div className="container form-page">
      <div>
        <PageHeading
          eyebrow="THERE’S A PLACE FOR YOUR FOOD HERE"
          title="Let’s put your kitchen on the map."
          description="From a home kitchen with a big dream to a restaurant with a story to tell. We’d love to get to know your business."
        />
        <div className="prose">
          <h3>A little preparation goes a long way.</h3>
          <ul>
            <li>Your business name and neighbourhood</li>
            <li>A few words about the food you make</li>
            <li>Your contact details</li>
          </ul>
          <p className="preview-notice">
            You’re trying the onboarding preview. You can prepare and download
            an application; live registration is not connected yet.
          </p>
        </div>
      </div>
      <div className="form-card">
        <Suspense fallback={<p>Preparing your application…</p>}>
          <JoinForm />
        </Suspense>
      </div>
    </div>
  );
}
