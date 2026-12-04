"use client";
import { Button } from "@/components/ui/button";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { useEffect, useState } from "react";
import { SearchInput } from "@/components/ui/search-input";
import { Checkbox } from "@/components/ui/checkbox";
import { useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";
import {
  businesses as sampleBusinesses,
  discoveryFoods,
  categories,
  startingPrice,
} from "@/data/catalog";
import type { Business, DiscoveryFood } from "@/types";
import {
  defaultFilters,
  filterBusinesses,
  filterFoods,
  type Filters,
} from "@/lib/discovery";
import { useApp } from "@/components/providers";
import { isStorefrontWishlistKey, savedFoodKey } from "@/lib/wishlist";
import {
  normalizeState,
  stateLabel,
  stateOptions,
} from "@/lib/nigerian-states";
import { BusinessCard } from "@/components/businesses/business-card";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/common";
import { parseRegion } from "@/data/regions";
import { RegionSelect } from "./region-select";
import { FoodCard } from "./food-card";
import { DiscoveryLoading } from "./discovery-loading";
export type DiscoveryMode =
  "all" | "restaurants" | "picks" | "hidden" | "saved" | "food";
type PublishedCatalog = { kitchens: Business[]; dishes: DiscoveryFood[] };

export function Discovery({
  mode = "all",
  published,
}: {
  mode?: DiscoveryMode;
  published: PublishedCatalog;
}) {
  const params = useSearchParams();
  const requestedCity = params.get("city");
  const requestedState = normalizeState(requestedCity);
  const { setCity, hydrated } = useApp();
  useEffect(() => {
    if (hydrated && requestedState) setCity(requestedState);
  }, [requestedState, setCity, hydrated]);
  if (!hydrated) return <DiscoveryLoading />;
  return (
    <DiscoveryResults
      mode={mode}
      published={published}
      initial={{
        query: params.get("q") || "",
        category: params.get("category") || "",
        region: parseRegion(params.get("region")),
        city: requestedCity === "all" ? "all" : requestedState || "",
        type: params.get("type") || "",
        maxPrice: Number(params.get("maxPrice")) || 0,
        minRating: Number(params.get("minRating")) || 0,
        maxDistance: Number(params.get("maxDistance")) || 0,
        open: params.get("open") === "true",
        delivery: params.get("delivery") === "true",
        pickup: params.get("pickup") === "true",
        verified: params.get("verified") === "true",
        isNew: params.get("isNew") === "true",
      }}
      trending={params.get("trending") === "true"}
      sort={params.get("sort") || "recommended"}
    />
  );
}
function DiscoveryResults({
  mode,
  published,
  initial,
  trending,
  sort,
}: {
  mode: DiscoveryMode;
  published: PublishedCatalog;
  initial: Partial<Filters>;
  trending: boolean;
  sort: string;
}) {
  const router = useRouter();
  const businesses = [...published.kitchens, ...sampleBusinesses];
  const dishes = [...published.dishes, ...discoveryFoods];
  const categoryNames = [
    ...new Set([
      ...categories.map(({ name }) => name),
      ...published.dishes.map(({ category }) => category),
    ]),
  ];
  const { city, saved, setCity, removeSaved } = useApp();
  const publishedKeys = new Set([
    ...published.kitchens.map(({ id }) => id),
    ...published.dishes.map(({ id }) => savedFoodKey(id)),
  ]);
  const withdrawn =
    mode === "saved"
      ? saved.filter(
          (key) => isStorefrontWishlistKey(key) && !publishedKeys.has(key),
        )
      : [];
  const [filters, setFilters] = useState<Filters>({
    ...defaultFilters,
    ...initial,
  });
  const serialized = JSON.stringify(initial);
  const [previousQuery, setPreviousQuery] = useState(serialized);
  // Inputs update synchronously; URL navigation can then restore the same state.
  if (previousQuery !== serialized) {
    setPreviousQuery(serialized);
    setFilters({ ...defaultFilters, ...initial });
  }
  const [open, setOpen] = useState(false);
  const effectiveCity = filters.city === "all" ? "" : filters.city || city;
  const noStateListings =
    mode !== "saved" &&
    Boolean(effectiveCity) &&
    !businesses.some((business) => business.city === effectiveCity);
  const emptyWishlist = mode === "saved" && saved.length === withdrawn.length;
  const collection = businesses
    .filter((b) =>
      mode === "picks"
        ? b.pick
        : mode === "hidden"
          ? b.hidden
          : mode === "saved"
            ? saved.includes(b.id)
            : mode === "restaurants"
              ? [
                  "restaurant",
                  "buka",
                  "home-kitchen",
                  "bakery",
                  "food-truck",
                  "drinks",
                  "caterer",
                  "soup-vendor",
                  "food-brand",
                ].includes(b.type)
              : true,
    )
    .filter((b) => !trending || b.trending);
  const activeFilters = {
    ...filters,
    city: mode === "saved" ? "" : effectiveCity,
  };
  const filtered =
    mode === "food" ? [] : filterBusinesses(activeFilters, collection, dishes);
  const results = [...filtered].sort((a, b) =>
    sort === "rating"
      ? (b.rating ?? -1) - (a.rating ?? -1)
      : sort === "price"
        ? startingPrice(a) - startingPrice(b)
        : sort === "distance"
          ? (a.distance ?? Infinity) - (b.distance ?? Infinity)
          : Number(b.trending || false) - Number(a.trending || false),
  );
  const foodResults =
    mode === "food" || mode === "saved"
      ? filterFoods(activeFilters, businesses, dishes)
          .filter(
            (food) => mode !== "saved" || saved.includes(savedFoodKey(food.id)),
          )
          .sort((a, b) => {
            const kitchenA = businesses.find(
              (kitchen) => kitchen.id === a.businessId,
            )!;
            const kitchenB = businesses.find(
              (kitchen) => kitchen.id === b.businessId,
            )!;
            if (sort === "price")
              return (a.price ?? Infinity) - (b.price ?? Infinity);
            if (sort === "rating") return (b.rating ?? -1) - (a.rating ?? -1);
            if (sort === "distance")
              return (
                (kitchenA.distance ?? Infinity) -
                (kitchenB.distance ?? Infinity)
              );
            return 0;
          })
      : [];
  const resultCount = foodResults.length + results.length;
  const mixedResults = foodResults.length > 0 && results.length > 0;
  const dishResultsOnly =
    mode === "food" || (foodResults.length > 0 && !mixedResults);
  let resultNoun = resultCount === 1 ? "place" : "places";
  if (dishResultsOnly) resultNoun = resultCount === 1 ? "dish" : "dishes";
  if (mixedResults || (mode === "saved" && resultCount === 0))
    resultNoun = "items";
  function updateParam(key: string, value: string | number | boolean) {
    const url = new URL(window.location.href);
    if (value) url.searchParams.set(key === "query" ? "q" : key, String(value));
    else url.searchParams.delete(key === "query" ? "q" : key);
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
  }
  const change = <K extends keyof Filters>(key: K, value: Filters[K]) => {
    setFilters((current) => ({ ...current, [key]: value }));
    updateParam(key, value);
  };
  const count = [
    filters.maxPrice,
    filters.minRating,
    filters.maxDistance,
    filters.open,
    filters.delivery,
    filters.pickup,
    filters.verified,
    filters.isNew,
    filters.type,
    filters.region,
  ].filter(Boolean).length;
  const clear = () => {
    setFilters({ ...defaultFilters, city: filters.city });
    const url = new URL(window.location.href);
    url.search = "";
    if (filters.city === "all") url.searchParams.set("city", "all");
    window.history.replaceState(null, "", url.pathname + url.search);
  };
  return (
    <>
      <div className="discovery-toolbar" id="search">
        <SearchInput
          wrapperClassName="discovery-query"
          aria-label="Search food, restaurants, chefs or locations"
          placeholder="Try jollof, Mama T’s, a chef or a neighbourhood…"
          value={filters.query}
          onChange={(e) => change("query", e.target.value)}
          onClear={filters.query ? () => change("query", "") : undefined}
        />
        <Button
          variant="plain"
          className="filter-toggle"
          onClick={() => setOpen(true)}
        >
          <SlidersHorizontal size={18} />
          Filters{count > 0 && <span className="filter-count">{count}</span>}
        </Button>
      </div>
      <div className="discovery-regions">
        <RegionSelect
          value={filters.region}
          onChange={(value) => change("region", value)}
        />
        <p>
          Filter by regional cuisine. Some dishes are shared across regions.
        </p>
        {filters.region && (
          <Button
            variant="plain"
            className="text-link clear-region"
            onClick={() => change("region", "")}
          >
            <X size={16} aria-hidden="true" />
            Clear region
          </Button>
        )}
      </div>
      <div className="filter-chips" aria-label="Food categories">
        <Button
          variant="plain"
          aria-pressed={!filters.category}
          className={!filters.category ? "selected" : ""}
          onClick={() => change("category", "")}
        >
          All food
        </Button>
        {categories.map((c) => (
          <Button
            variant="plain"
            key={c.name}
            aria-pressed={filters.category === c.name}
            className={filters.category === c.name ? "selected" : ""}
            onClick={() =>
              change("category", filters.category === c.name ? "" : c.name)
            }
          >
            {c.name}
          </Button>
        ))}
      </div>
      <div className="results-heading">
        <p aria-live="polite">
          {resultCount} {resultNoun}{" "}
          {mode === "saved"
            ? "saved"
            : effectiveCity
              ? `to discover in ${stateLabel(effectiveCity)}`
              : "across Nigeria"}
        </p>
        <label>
          Sort by
          <NativeSelect
            wrapperClassName="results-sort"
            aria-label="Sort results"
            value={sort}
            onChange={(e) => updateParam("sort", e.target.value)}
          >
            <NativeSelectOption value="recommended">
              Recommended
            </NativeSelectOption>
            <NativeSelectOption value="rating">
              Highest rated
            </NativeSelectOption>
            <NativeSelectOption value="price">Lowest price</NativeSelectOption>
            <NativeSelectOption value="distance">
              Nearest first
            </NativeSelectOption>
          </NativeSelect>
        </label>
      </div>
      {withdrawn.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--card-border)] p-4">
          <p>
            {withdrawn.length} saved{" "}
            {withdrawn.length === 1 ? "item is" : "items are"} no longer listed.
          </p>
          <Button variant="link" onClick={() => removeSaved(withdrawn)}>
            Remove unavailable items
          </Button>
        </div>
      )}
      {resultCount ? (
        <>
          {mixedResults && <h2 className="mb-4 text-2xl">Saved dishes</h2>}
          {foodResults.length > 0 && (
            <div className="dish-grid discovery-results">
              {foodResults.map((food) => (
                <FoodCard
                  key={food.id}
                  food={food}
                  business={businesses.find(
                    (kitchen) => kitchen.id === food.businessId,
                  )!}
                />
              ))}
            </div>
          )}
          {mixedResults && (
            <h2 className="mt-10 mb-4 text-2xl">Saved places</h2>
          )}
          {results.length > 0 && (
            <div className="business-grid discovery-results">
              {results.map((b) => (
                <BusinessCard
                  key={b.id}
                  business={b}
                  editorial={mode === "hidden" || mode === "picks"}
                />
              ))}
            </div>
          )}
        </>
      ) : noStateListings ? (
        <EmptyState
          title={`No kitchens listed in ${stateLabel(effectiveCity)} yet.`}
          description="You can search other states or come back as more kitchens join."
        >
          <Button
            variant="plain"
            className="button button-secondary"
            onClick={() => change("city", "all")}
          >
            Browse all states
          </Button>
        </EmptyState>
      ) : (
        <EmptyState
          title={
            emptyWishlist
              ? "Save the food you love."
              : "We couldn’t find that yet."
          }
          description={
            emptyWishlist
              ? "Tap the heart on a dish or kitchen to keep it here for your next craving."
              : "Try another region, category or state, or clear your filters to see more food."
          }
        >
          <Button
            variant="plain"
            className="button button-secondary"
            onClick={() => {
              clear();
              if (emptyWishlist) router.push("/discover");
            }}
          >
            {emptyWishlist ? "Discover places" : "Clear search and filters"}
          </Button>
        </EmptyState>
      )}
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Find your kind of good"
        drawer
      >
        <div className="filter-fields">
          {mode !== "saved" && (
            <label className="field">
              State
              <NativeSelect
                value={filters.city || city}
                onChange={(e) => {
                  change("city", e.target.value);
                  if (e.target.value !== "all") setCity(e.target.value);
                }}
              >
                <NativeSelectOption value="all">All states</NativeSelectOption>
                {stateOptions.map(({ value, label }) => (
                  <NativeSelectOption key={value} value={value}>
                    {label}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </label>
          )}
          <RegionSelect
            value={filters.region}
            onChange={(value) => change("region", value)}
          />
          {published.dishes.length > 0 && (
            <label className="field">
              Menu category
              <NativeSelect
                value={filters.category}
                onChange={(event) => change("category", event.target.value)}
              >
                <NativeSelectOption value="">Every category</NativeSelectOption>
                {categoryNames.map((category) => (
                  <NativeSelectOption key={category} value={category}>
                    {category}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </label>
          )}
          <label className="field">
            Budget per item
            <NativeSelect
              value={filters.maxPrice}
              onChange={(e) => change("maxPrice", Number(e.target.value))}
            >
              <NativeSelectOption value="0">Any budget</NativeSelectOption>
              <NativeSelectOption value="2000">Up to ₦2,000</NativeSelectOption>
              <NativeSelectOption value="5000">Up to ₦5,000</NativeSelectOption>
              <NativeSelectOption value="10000">
                Up to ₦10,000
              </NativeSelectOption>
              <NativeSelectOption value="20000">
                Up to ₦20,000
              </NativeSelectOption>
            </NativeSelect>
          </label>
          <label className="field">
            {mode === "food" ? "Minimum food rating" : "Minimum rating"}
            <NativeSelect
              value={filters.minRating}
              onChange={(e) => change("minRating", Number(e.target.value))}
            >
              <NativeSelectOption value="0">All ratings</NativeSelectOption>
              <NativeSelectOption value="4.5">4.5 and above</NativeSelectOption>
              <NativeSelectOption value="4.8">4.8 and above</NativeSelectOption>
              <NativeSelectOption value="4.9">4.9 and above</NativeSelectOption>
            </NativeSelect>
          </label>
          <label className="field">
            Distance
            <NativeSelect
              value={filters.maxDistance}
              onChange={(e) => change("maxDistance", Number(e.target.value))}
            >
              <NativeSelectOption value="0">Any distance</NativeSelectOption>
              <NativeSelectOption value="2">Within 2 km</NativeSelectOption>
              <NativeSelectOption value="3">Within 3 km</NativeSelectOption>
              <NativeSelectOption value="5">Within 5 km</NativeSelectOption>
            </NativeSelect>
          </label>
          <label className="field">
            Business type
            <NativeSelect
              value={filters.type}
              onChange={(e) => change("type", e.target.value)}
            >
              <NativeSelectOption value="">
                Every kind of kitchen
              </NativeSelectOption>
              {[
                "restaurant",
                "buka",
                "home-kitchen",
                "bakery",
                "chef",
                "caterer",
                "soup-vendor",
                "food-brand",
                "food-truck",
                "drinks",
              ].map((t) => (
                <NativeSelectOption value={t} key={t}>
                  {t.replaceAll("-", " ")}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </label>
          <div className="filter-checks">
            {(
              [
                ["open", "Open now"],
                ["delivery", "Delivery"],
                ["pickup", "Pickup"],
                ["verified", "Verified"],
                ["isNew", "New discoveries"],
              ] as const
            ).map(([key, label]) => (
              <label key={key}>
                <Checkbox
                  checked={filters[key]}
                  onCheckedChange={(checked) => change(key, checked === true)}
                />
                {label}
              </label>
            ))}
          </div>
          <p className="subtle-note">
            Distances, opening status and ratings for demo kitchens are
            illustrative.
          </p>
        </div>
        <div className="filter-actions">
          <Button variant="plain" className="text-link" onClick={clear}>
            Reset filters
          </Button>
          <Button
            variant="plain"
            className="button"
            onClick={() => setOpen(false)}
          >
            Show {resultCount} {resultNoun}
          </Button>
        </div>
      </Dialog>
    </>
  );
}
