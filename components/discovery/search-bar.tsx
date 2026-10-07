"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, MapPin, Search } from "lucide-react";
import { useApp } from "@/components/providers";
export function SearchBar({ hero = false }: { hero?: boolean }) {
  const { city, setCity } = useApp();
  const [query, setQuery] = useState("");
  const router = useRouter();
  return (
    <form
      className={`search-bar ${hero ? "hero-search-form" : ""}`}
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        router.push(`/discover?q=${encodeURIComponent(query)}&city=${city}`);
      }}
    >
      <label className="search-location">
        <MapPin size={20} />
        <div>
          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            aria-label="Search city"
          >
            <option>Abuja</option>
            <option>Lagos</option>
          </select>
        </div>
      </label>
      <label className="search-input">
        <Search size={20} />
        <span className="sr-only">Search food, restaurants or cravings</span>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search food or a kitchen"
        />
      </label>
      <button type="submit" className="button">
        Search
        <ArrowRight size={18} />
      </button>
    </form>
  );
}
