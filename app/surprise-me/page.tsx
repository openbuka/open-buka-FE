import { SurpriseMe } from "@/components/discovery/surprise-me";
import { PageHeading } from "@/components/ui/common";
import { pageMetadata } from "@/lib/metadata";
export const metadata = pageMetadata(
  "Surprise me",
  "Let your mood, budget and neighbourhood lead you to your next favourite meal.",
  "/surprise-me",
);
export default function Page() {
  return (
    <div className="container page-content">
      <PageHeading
        eyebrow="LET YOUR APPETITE TAKE A CHANCE"
        title="Let’s find you a meal."
        description="Set a budget, pick a craving, and leave the rest to us."
      />
      <SurpriseMe full />
    </div>
  );
}
