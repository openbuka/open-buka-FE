"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useApp } from "@/components/providers";
import { businesses } from "@/data/catalog";
import { stateLabel } from "@/lib/nigerian-states";
import { SearchBar } from "./search-bar";
import type { ReactNode } from "react";

export function OpenKitchensLink({
  published = {},
}: {
  published?: Record<string, number>;
}) {
  const { city } = useApp();
  const openCount =
    businesses.filter((business) => business.city === city && business.open)
      .length + (published[city] ?? 0);
  return (
    <Link href={`/discover?city=${encodeURIComponent(city)}&open=true`}>
      {openCount} {openCount === 1 ? "place" : "places"} open now in{" "}
      {stateLabel(city)}
    </Link>
  );
}

export function HeroSearch({ openKitchens }: { openKitchens: ReactNode }) {
  const { city } = useApp();
  const cityQuery = `city=${encodeURIComponent(city)}`;

  return (
    <div className="hero-search-content">
      <h2>What’s good around you?</h2>
      <SearchBar />
      <div className="hero-search-status">
        {openKitchens}
        <span className="hero-search-dot" aria-hidden="true">
          ·
        </span>
        <Link href={`/discover?${cityQuery}&maxDistance=3&sort=distance`}>
          Browse nearby <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

export function HeroActions() {
  const { city } = useApp();
  const cityQuery = `city=${encodeURIComponent(city)}`;

  return (
    <div className="hero-actions">
      <div className="hero-action-buttons">
        <Button asChild>
          <Link href={`/food?${cityQuery}`}>
            Explore food <ArrowRight size={19} aria-hidden="true" />
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/business">I’m a food business</Link>
        </Button>
      </div>
      <div className="hero-popular-searches">
        <p>People are searching</p>
        <nav aria-label="Popular food searches">
          {["jollof", "amala", "suya", "zobo"].map((query) => (
            <Link key={query} href={`/discover?q=${query}&${cityQuery}`}>
              {query}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
