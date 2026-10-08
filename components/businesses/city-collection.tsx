"use client";
import { businesses } from "@/data/catalog";
import { useApp } from "@/components/providers";
import { BusinessCard } from "./business-card";
export function CityCollection({ hidden = false }: { hidden?: boolean }) {
  const { city } = useApp();
  const places = businesses
    .filter(
      (b) => b.city === city && (hidden ? b.hidden : b.trending || b.pick),
    )
    .slice(0, hidden ? 2 : 3);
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
