"use client";
import { businesses } from "@/data/catalog";
import { useApp } from "@/components/providers";
import { BusinessCard } from "./business-card";
import { stateLabel } from "@/lib/nigerian-states";
export function CityCollection({ hidden = false }: { hidden?: boolean }) {
  const { city } = useApp();
  const places = businesses
    .filter(
      (b) => b.city === city && (hidden ? b.hidden : b.trending || b.pick),
    )
    .slice(0, hidden ? 2 : 3);
  if (places.length === 0) {
    return (
      <p className="text-muted-foreground">
        {hidden ? "No neighbourhood finds" : "No featured kitchens"} in{" "}
        {stateLabel(city)} yet.
      </p>
    );
  }
  return (
    <div
      className={`business-grid ${hidden ? "neighbourhood-list" : ""}`}
      data-reveal-group
    >
      {places.map((b) => (
        <BusinessCard
          key={b.id}
          business={b}
          editorial={hidden}
          layout={hidden ? "feature" : "standard"}
        />
      ))}
    </div>
  );
}
