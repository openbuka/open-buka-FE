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
    .slice(0, 3);
  return (
    <div
      className={`business-grid ${hidden ? "three-columns neighbourhood-list" : ""}`}
    >
      {places.map((b) => (
        <BusinessCard key={b.id} business={b} editorial={hidden} />
      ))}
    </div>
  );
}
