import { Suspense } from "react";
import { PageHeading } from "@/components/ui/common";
import { Discovery, type DiscoveryMode } from "./discovery";
import { DiscoveryLoading } from "./discovery-loading";
export function DiscoveryPage({
  title,
  description,
  eyebrow,
  mode = "all",
}: {
  title: string;
  description: string;
  eyebrow: string;
  mode?: DiscoveryMode;
}) {
  return (
    <div
      className={`container page-content ${mode === "picks" || mode === "hidden" ? `collection-page collection-${mode}` : ""}`}
    >
      <PageHeading title={title} description={description} eyebrow={eyebrow} />
      {mode === "food" && (
        <p className="page-note">
          Demo kitchen prices, offers and ratings are illustrative.
        </p>
      )}
      <Suspense fallback={<DiscoveryLoading />}>
        <Discovery mode={mode} />
      </Suspense>
    </div>
  );
}
