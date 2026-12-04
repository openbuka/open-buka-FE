import { Suspense } from "react";
import { PageHeading } from "@/components/ui/common";
import { Discovery, type DiscoveryMode } from "./discovery";
import { DiscoveryLoading } from "./discovery-loading";
import { io } from "next/cache";
import { listPublishedStorefronts } from "@/lib/vendor-identity";
import {
  storefrontDishes,
  storefrontKitchen,
  storefrontWithImageUrls,
} from "@/lib/public-catalog";

async function CatalogResults({ mode }: { mode: DiscoveryMode }) {
  if (mode === "picks" || mode === "hidden") {
    return <Discovery mode={mode} published={{ kitchens: [], dishes: [] }} />;
  }
  await io();
  const stores = listPublishedStorefronts().map(storefrontWithImageUrls);
  return (
    <Discovery
      mode={mode}
      published={{
        kitchens: stores.map(storefrontKitchen),
        dishes: stores.flatMap(storefrontDishes),
      }}
    />
  );
}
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
          Prices, offers and ratings for demo kitchens are illustrative.
        </p>
      )}
      <Suspense fallback={<DiscoveryLoading />}>
        <CatalogResults mode={mode} />
      </Suspense>
    </div>
  );
}
