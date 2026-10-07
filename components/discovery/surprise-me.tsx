"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Shuffle, MapPin, Clock3 } from "lucide-react";
import { recommendationCandidates } from "@/lib/discovery";
import { businesses, naira } from "@/data/catalog";
import { useApp } from "@/components/providers";
import { Photo, Rating } from "@/components/ui/common";
import type { Food } from "@/types";

export function SurpriseMe({ full = false }: { full?: boolean }) {
  const { city } = useApp();
  return <CitySurprise key={city} city={city} full={full} />;
}
function CitySurprise({ city, full }: { city: string; full: boolean }) {
  const { addItem } = useApp();
  const [budget, setBudget] = useState(5000);
  const [mood, setMood] = useState("Comfort");
  const [nearby, setNearby] = useState(true);
  const [result, setResult] = useState<Food | null>(null);
  const [attempted, setAttempted] = useState(false);
  function choose() {
    const candidates = recommendationCandidates(budget, mood, nearby, city);
    const different = candidates.filter((f) => f.id !== result?.id);
    const pool = different.length ? different : candidates;
    setResult(pool[Math.floor(Math.random() * pool.length)] || null);
    setAttempted(true);
  }
  function reset() {
    setResult(null);
    setAttempted(false);
  }
  const business = result
    ? businesses.find((b) => b.id === result.businessId)
    : null;
  return (
    <div className={`surprise-panel ${full ? "surprise-full" : ""}`}>
      {!full && (
        <div className="surprise-intro">
          <h2>Not sure what to eat?</h2>
          <p>Choose your budget and craving. We’ll find a meal near you.</p>
        </div>
      )}
      <form
        className="meal-finder"
        aria-label="Find a meal"
        onSubmit={(e) => {
          e.preventDefault();
          choose();
        }}
      >
        <label>
          Budget
          <select
            value={budget}
            onChange={(e) => {
              setBudget(Number(e.target.value));
              reset();
            }}
          >
            {[2000, 5000, 10000, 20000].map((value) => (
              <option key={value} value={value}>
                Up to {naira(value)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Craving
          <select
            value={mood}
            onChange={(e) => {
              setMood(e.target.value);
              reset();
            }}
          >
            <option value="Comfort">Comfort food</option>
            <option value="Spicy">Something spicy</option>
            <option value="Healthy">Something fresh</option>
            <option value="Treat">A little treat</option>
            <option value="Quick">A quick bite</option>
            <option value="Something new">Something new</option>
          </select>
        </label>
        <label>
          Distance
          <select
            value={nearby ? "nearby" : "anywhere"}
            onChange={(e) => {
              setNearby(e.target.value === "nearby");
              reset();
            }}
          >
            <option value="nearby">Within 3 km</option>
            <option value="anywhere">Anywhere in {city}</option>
          </select>
        </label>
        <button className="button" type="submit">
          <Shuffle size={19} />
          {attempted ? "Try another meal" : "Surprise me"}
        </button>
      </form>
      <p className="surprise-note">
        <MapPin size={15} /> Suggestions in {city}. Prices exclude delivery.
      </p>
      <div className="recommendation-slot" aria-live="polite">
        {result && business ? (
          <article className="recommendation" key={result.id}>
            <Photo
              name={result.image}
              alt={result.name}
              sizes="(max-width: 760px) 90vw, 280px"
            />
            <div className="recommendation-copy">
              <p className="recommendation-label">How about this?</p>
              <h3>{result.name}</h3>
              <p>{business.name}</p>
              <div className="recommendation-meta">
                <Rating value={business.rating} />
                <span>
                  <MapPin size={16} />
                  {business.distance} km
                </span>
                <span>
                  <Clock3 size={16} />
                  {business.deliveryTime}
                </span>
              </div>
              <div className="button-row">
                <button className="button" onClick={() => addItem(result.id)}>
                  Add to bag · {naira(result.price)}
                </button>
                <Link className="text-link" href={`/business/${business.slug}`}>
                  View kitchen
                  <ArrowRight size={18} />
                </Link>
              </div>
            </div>
          </article>
        ) : attempted ? (
          <div className="recommendation-empty">
            <h3>No match just yet.</h3>
            <p>
              Try a different craving, a higher budget or a little further away.
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
