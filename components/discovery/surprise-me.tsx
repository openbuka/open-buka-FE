"use client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { useEffect, useState } from "react";
import { useAnimate } from "motion/react-mini";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { mealSchema, type MealValues } from "@/lib/form-schemas";
import Link from "next/link";
import { ArrowRight, Shuffle, MapPin, Clock3 } from "lucide-react";
import { recommendationCandidates } from "@/lib/discovery";
import { stateLabel } from "@/lib/nigerian-states";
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
  const locationLabel = stateLabel(city);
  const { register, handleSubmit } = useForm<MealValues>({
    resolver: zodResolver(mealSchema),
    defaultValues: { budget: "5000", mood: "Comfort", distance: "nearby" },
  });
  const [result, setResult] = useState<Food | null>(null);
  const [attempted, setAttempted] = useState(false);
  const [resultScope, animate] = useAnimate<HTMLDivElement>();

  useEffect(() => {
    const region = resultScope.current;
    const card = region?.firstElementChild as HTMLElement | null;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    // Results remain readable and usable without the animation enhancement.
    if (
      !card ||
      preference.matches ||
      !Element.prototype.animate ||
      card.matches(":focus-within")
    )
      return;

    // Keep the card and its controls stationary, with full text contrast.
    const targets = Array.from(
      card.querySelectorAll<HTMLElement>(
        ".photo, .recommendation-copy > :not(.button-row)",
      ),
    );
    if (!targets.length)
      targets.push(...(Array.from(card.children) as HTMLElement[]));
    const animations = targets.map((target, index) =>
      animate(
        target,
        {
          ...(target.matches(".photo") ? { opacity: [0.6, 1] } : {}),
          transform: target.matches(".photo")
            ? ["scale(0.975)", "scale(1)"]
            : ["translateY(8px)", "translateY(0px)"],
        },
        {
          duration: target.matches(".photo") ? 0.55 : 0.45,
          delay: index * 0.045,
          ease: [0.22, 1, 0.36, 1],
        },
      ),
    );
    function settle() {
      animations.forEach((animation) => animation.cancel());
      targets.forEach((target) => {
        target.style.removeProperty("opacity");
        target.style.removeProperty("transform");
      });
    }
    function respectPreference() {
      if (preference.matches) settle();
    }
    region.addEventListener("focusin", settle);
    region.addEventListener("pointerdown", settle);
    preference.addEventListener("change", respectPreference);
    return () => {
      settle();
      region.removeEventListener("focusin", settle);
      region.removeEventListener("pointerdown", settle);
      preference.removeEventListener("change", respectPreference);
    };
  }, [animate, attempted, result?.id, resultScope]);

  function choose(values: MealValues) {
    const candidates = recommendationCandidates(
      Number(values.budget),
      values.mood,
      values.distance === "nearby",
      city,
    );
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
    <div
      className={`surprise-panel meal-picker ${full ? "surprise-full" : ""}`}
    >
      <div className="meal-picker-layout">
        {!full && (
          <div className="surprise-intro">
            <h2>Not sure what to eat?</h2>
            <p>Tell us your budget and craving. We’ll pick a meal for you.</p>
            <span className="meal-picker-city">
              <MapPin size={17} aria-hidden="true" /> Finding food in{" "}
              {locationLabel}
            </span>
          </div>
        )}
        <div className="meal-picker-form">
          <form
            className="meal-finder"
            aria-label="Find a meal"
            noValidate
            onSubmit={(event) => handleSubmit(choose)(event)}
          >
            <label>
              Budget
              <NativeSelect {...register("budget", { onChange: reset })}>
                {[2000, 5000, 10000, 20000].map((value) => (
                  <NativeSelectOption key={value} value={value}>
                    Up to {naira(value)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </label>
            <label>
              Craving
              <NativeSelect {...register("mood", { onChange: reset })}>
                <NativeSelectOption value="Comfort">
                  Comfort food
                </NativeSelectOption>
                <NativeSelectOption value="Spicy">
                  Something spicy
                </NativeSelectOption>
                <NativeSelectOption value="Healthy">
                  Something fresh
                </NativeSelectOption>
                <NativeSelectOption value="Treat">
                  A little treat
                </NativeSelectOption>
                <NativeSelectOption value="Quick">
                  A quick bite
                </NativeSelectOption>
                <NativeSelectOption value="Something new">
                  Something new
                </NativeSelectOption>
              </NativeSelect>
            </label>
            <label>
              Distance
              <NativeSelect {...register("distance", { onChange: reset })}>
                <NativeSelectOption value="nearby">
                  Within 3 km
                </NativeSelectOption>
                <NativeSelectOption value="anywhere">
                  Anywhere in {locationLabel}
                </NativeSelectOption>
              </NativeSelect>
            </label>
            <Button variant="plain" className="button" type="submit">
              <Shuffle size={19} aria-hidden="true" />
              {attempted ? "Try another meal" : "Surprise me"}
            </Button>
          </form>
          <p className="surprise-note">
            {full ? `Suggestions in ${locationLabel}. ` : ""}Meal prices exclude
            delivery.
          </p>
        </div>
      </div>
      <div ref={resultScope} className="recommendation-slot" aria-live="polite">
        {result && business ? (
          <Card asChild>
            <article
              className="recommendation"
              key={result.id}
              style={{ animation: "none" }}
            >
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
                  <Button
                    variant="plain"
                    className="button"
                    onClick={() => addItem(result.id)}
                  >
                    Add to bag · {naira(result.price)}
                  </Button>
                  <Link
                    className="text-link"
                    href={`/business/${business.slug}`}
                  >
                    View kitchen
                    <ArrowRight size={18} />
                  </Link>
                </div>
              </div>
            </article>
          </Card>
        ) : attempted ? (
          <div className="recommendation-empty">
            <h3>No match just yet.</h3>
            <p>
              {businesses.some((business) => business.city === city)
                ? "Try a different craving, a higher budget or a little further away."
                : `No kitchens are listed in ${locationLabel} yet. Choose another state to find a meal.`}
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
