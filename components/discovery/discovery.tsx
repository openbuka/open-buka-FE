"use client";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { businesses, categories, startingPrice } from "@/data/catalog";
import {
  defaultFilters,
  filterBusinesses,
  type Filters,
} from "@/lib/discovery";
import { useApp } from "@/components/providers";
import { BusinessCard } from "@/components/businesses/business-card";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/common";
import { DiscoveryLoading } from "./discovery-loading";
export type DiscoveryMode =
  "all" | "restaurants" | "picks" | "hidden" | "saved";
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
      ? b.rating - a.rating
      : sort === "price"
        ? startingPrice(a) - startingPrice(b)
        : sort === "distance"
          ? a.distance - b.distance
          : Number(b.trending || false) - Number(a.trending || false),
  );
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
          <input
            placeholder="Try jollof, Mama T’s, a chef or a neighbourhood…"
            value={filters.query}
            onChange={(e) => change("query", e.target.value)}
          />
          {filters.query && (
            <button
              className="icon-button"
              aria-label="Clear search"
              onClick={() => change("query", "")}
            >
              <X size={16} />
            </button>
          )}
        </label>
        <button className="filter-toggle" onClick={() => setOpen(true)}>
          <SlidersHorizontal size={18} />
          Filters{count > 0 && <span className="filter-count">{count}</span>}
        </button>
      </div>
      <div className="filter-chips" aria-label="Food categories">
        <button
          aria-pressed={!filters.category}
          className={!filters.category ? "selected" : ""}
          onClick={() => change("category", "")}
        >
          All food
        </button>
        {categories.map((c) => (
          <button
            key={c.name}
            aria-pressed={filters.category === c.name}
            className={filters.category === c.name ? "selected" : ""}
            onClick={() =>
              change("category", filters.category === c.name ? "" : c.name)
            }
          >
            {c.name}
          </button>
        ))}
      </div>
      <div className="results-heading">
        <p aria-live="polite">
          {results.length} {results.length === 1 ? "place" : "places"}{" "}
          {mode === "saved"
            ? "saved"
            : effectiveCity
              ? `to discover in ${effectiveCity}`
              : "across both cities"}
        </p>
        <label>
          Sort by
          <select
            aria-label="Sort results"
            value={sort}
            onChange={(e) => updateParam("sort", e.target.value)}
          >
            <option value="recommended">Recommended</option>
            <option value="rating">Highest rated</option>
            <option value="price">Lowest price</option>
            <option value="distance">Nearest first</option>
          </select>
        </label>
      </div>
      {results.length ? (
        <div className="business-grid discovery-results">
          {results.map((b) => (
            <BusinessCard
              key={b.id}
              business={b}
              editorial={mode === "hidden" || mode === "picks"}
            />
          ))}
        </div>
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
              : "Try another craving, food or location. A small filter change can open up something good."
          }
        >
          <button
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
          </button>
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
              <select
                value={filters.city || city}
                onChange={(e) => {
                  change("city", e.target.value);
                  if (e.target.value !== "all") setCity(e.target.value);
                }}
              >
                <option value="Abuja">Abuja</option>
                <option value="Lagos">Lagos</option>
                <option value="all">All cities</option>
              </select>
            </label>
          )}
          <label className="field">
            Budget per item
            <select
              value={filters.maxPrice}
              onChange={(e) => change("maxPrice", Number(e.target.value))}
            >
              <option value="0">Any budget</option>
              <option value="2000">Up to ₦2,000</option>
              <option value="5000">Up to ₦5,000</option>
              <option value="10000">Up to ₦10,000</option>
              <option value="20000">Up to ₦20,000</option>
            </select>
          </label>
          <label className="field">
            Minimum rating
            <select
              value={filters.minRating}
              onChange={(e) => change("minRating", Number(e.target.value))}
            >
              <option value="0">All ratings</option>
              <option value="4.5">4.5 and above</option>
              <option value="4.8">4.8 and above</option>
              <option value="4.9">4.9 and above</option>
            </select>
          </label>
          <label className="field">
            Distance
            <select
              value={filters.maxDistance}
              onChange={(e) => change("maxDistance", Number(e.target.value))}
            >
              <option value="0">Anywhere in the city</option>
              <option value="2">Within 2 km</option>
              <option value="3">Within 3 km</option>
              <option value="5">Within 5 km</option>
            </select>
          </label>
          <label className="field">
            Business type
            <select
              value={filters.type}
              onChange={(e) => change("type", e.target.value)}
            >
              <option value="">Every kind of kitchen</option>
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
                <option value={t} key={t}>
                  {t.replaceAll("-", " ")}
                </option>
              ))}
            </select>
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
                <input
                  type="checkbox"
                  checked={filters[key]}
                  onChange={(e) => change(key, e.target.checked)}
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
          <button className="text-link" onClick={clear}>
            Reset filters
          </button>
          <button className="button" onClick={() => setOpen(false)}>
            Show {results.length} places
          </button>
        </div>
      </Dialog>
    </>
  );
}
