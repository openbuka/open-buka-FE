"use client";

import Link from "next/link";
import { ArrowUpRight, MapPin, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Photo } from "@/components/ui/common";
import { useApp } from "@/components/providers";
import { businesses } from "@/data/catalog";
import { FoodDiscount, FoodPrice, FoodRating } from "./food-details";
import type { DiscoveryFood } from "@/types";
import { canAddToBag } from "@/lib/ordering";

export function FoodCard({
  food,
  showKitchen = true,
}: {
  food: DiscoveryFood;
  showKitchen?: boolean;
}) {
  const { addItem } = useApp();
  const business = businesses.find((b) => b.id === food.businessId)!;
  const available = canAddToBag(business);
  return (
    <Card asChild>
      <article className="dish-card" id={showKitchen ? undefined : food.id}>
        <FoodDiscount food={food} />
        <Photo
          name={food.image}
          alt={
            food.source
              ? `${food.name} at ${business.name}`
              : `${food.name} — illustrative menu photography`
          }
          sizes="(max-width: 600px) 90vw, (max-width: 1000px) 45vw, 30vw"
        />
        <div className="dish-card-content">
          <div className="dish-card-meta">
            <span className="dish-category">{food.category}</span>
            <FoodRating food={food} />
          </div>
          <h3>{food.name}</h3>
          {showKitchen && (
            <Link href={`/business/${business.slug}`} className="dish-kitchen">
              {business.name}
              <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          )}
          <p>{food.description}</p>
          {showKitchen && (
            <span className="dish-location">
              <MapPin size={15} aria-hidden="true" />
              {business.location}, {business.city}
            </span>
          )}
          <div className="dish-card-bottom">
            <FoodPrice food={food} />
            <Button
              disabled={!available}
              onClick={() => addItem(food.id)}
              aria-label={`Add ${food.name} to bag`}
            >
              {available ? "Add to bag" : "Closed"}
              <Plus size={16} aria-hidden="true" />
            </Button>
          </div>
        </div>
      </article>
    </Card>
  );
}
