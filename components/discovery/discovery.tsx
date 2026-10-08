"use client";
import { Button } from "@/components/ui/button";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { businesses, categories, startingPrice } from "@/data/catalog";
import {
  defaultFilters,
  filterBusinesses,
  filterFoods,
  type Filters,
} from "@/lib/discovery";
import { useApp } from "@/components/providers";
import { BusinessCard } from "@/components/businesses/business-card";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/common";
import { parseRegion } from "@/data/regions";
import { RegionSelect } from "./region-select";
import { FoodCard } from "./food-card";
import { DiscoveryLoading } from "./discovery-loading";
export type DiscoveryMode =
  "all" | "restaurants" | "picks" | "hidden" | "saved" | "food";
export function Discovery({ mode = "all" }: { mode?: DiscoveryMode }) {
  const params = useSearchParams();
  const requestedCity = params.get("city");
  const { setCity, hydrated } = useApp();
  useEffect(() => {
    if (hydrated && (requestedCity === "Abuja" || requestedCity === "Lagos")) {
      setCity(requestedCity);
    }
  }, [requestedCity, setCity, hydrated]);
  if (!hydrated) return <DiscoveryLoading />;
  return (
    <DiscoveryResults
      mode={mode}
      initial={{
        query: params.get("q") || "",
        category: params.get("category") || "",
        region: parseRegion(params.get("region")),
        city: requestedCity === "all" ? "all" : "",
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
  initial,
  trending,
  sort,
}: {
  mode: DiscoveryMode;
  initial: Partial<Filters>;
  trending: boolean;
  sort: string;
}) {
  const router = useRouter();
  const { city, saved, setCity } = useApp();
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
                ].includes(b.type)
              : true,
    )
    .filter((b) => !trending || b.trending);
  const filtered = filterBusinesses(
    { ...filters, city: mode === "saved" ? "" : effectiveCity },
    collection,
  );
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
    mode === "food"
      ? filterFoods({ ...filters, city: effectiveCity }).sort((a, b) => {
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
              (kitchenA.distance ?? Infinity) - (kitchenB.distance ?? Infinity)
            );
          return 0;
        })
      : [];
  const resultCount = mode === "food" ? foodResults.length : results.length;
  const resultNoun =
    mode === "food"
      ? resultCount === 1
        ? "dish"
        : "dishes"
      : resultCount === 1
        ? "place"
        : "places";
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
        <label className="discovery-search">
          <Search size={20} />
          <span className="sr-only">
            Search food, restaurants, chefs or locations
          </span>
          <Input
            placeholder="Try jollof, Mama T’s, a chef or a neighbourhood…"
            value={filters.query}
            onChange={(e) => change("query", e.target.value)}
          />
          {filters.query && (
            <Button
              variant="plain"
              className="icon-button"
              aria-label="Clear search"
              onClick={() => change("query", "")}
            >
              <X size={16} />
            </Button>
          )}
        </label>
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
          Explore regional cooking in your selected city. Some dishes are shared
          across regions.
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
              ? `to discover in ${effectiveCity}`
              : "across both cities"}
        </p>
        <label>
          Sort by
          <NativeSelect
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
      {resultCount ? (
        mode === "food" ? (
          <div className="dish-grid discovery-results">
            {foodResults.map((food) => (
              <FoodCard key={food.id} food={food} />
            ))}
          </div>
        ) : (
          <div className="business-grid discovery-results">
            {results.map((b) => (
              <BusinessCard
                key={b.id}
                business={b}
                editorial={mode === "hidden" || mode === "picks"}
              />
            ))}
          </div>
        )
      ) : (
        <EmptyState
          title={
            mode === "saved" && saved.length === 0
              ? "Save the food you love."
              : "We couldn’t find that yet."
          }
          description={
            mode === "saved" && saved.length === 0
              ? "Tap the heart on a kitchen to keep it here for your next craving."
              : "Try another region, category or city, or clear your filters to see more food."
          }
        >
          <Button
            variant="plain"
            className="button button-secondary"
            onClick={() => {
              clear();
              if (mode === "saved" && saved.length === 0)
                router.push("/discover");
            }}
          >
            {mode === "saved" && saved.length === 0
              ? "Discover places"
              : "Clear search and filters"}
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
              Location
              <NativeSelect
                value={filters.city || city}
                onChange={(e) => {
                  change("city", e.target.value);
                  if (e.target.value !== "all") setCity(e.target.value);
                }}
              >
                <NativeSelectOption value="Abuja">Abuja</NativeSelectOption>
                <NativeSelectOption value="Lagos">Lagos</NativeSelectOption>
                <NativeSelectOption value="all">All cities</NativeSelectOption>
              </NativeSelect>
            </label>
          )}
          <RegionSelect
            value={filters.region}
            onChange={(value) => change("region", value)}
          />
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
              <NativeSelectOption value="0">
                Anywhere in the city
              </NativeSelectOption>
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
            Distances, opening status and ratings are illustrative in this
            preview.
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
