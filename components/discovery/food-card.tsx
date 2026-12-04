"use client";

import Link from "next/link";
import { ArrowUpRight, MapPin, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Photo } from "@/components/ui/common";
import { useApp } from "@/components/providers";
import { FoodDiscount, FoodPrice, FoodRating } from "./food-details";
import { SaveButton } from "./save-button";
import type { Business, DiscoveryFood } from "@/types";
import { canAddToBag } from "@/lib/ordering";
import { savedFoodKey } from "@/lib/wishlist";

export function FoodCard({
  food,
  business,
  showKitchen = true,
}: {
  food: DiscoveryFood;
  business: Business;
  showKitchen?: boolean;
}) {
  const { addItem } = useApp();
  const available = canAddToBag(business) && food.available !== false;
  return (
    <Card asChild>
      <article className="dish-card" id={showKitchen ? undefined : food.id}>
        <FoodDiscount food={food} />
        <Photo
          name={food.image}
          alt={
            business.published || food.source
              ? `${food.name} at ${business.name}`
              : `${food.name} — illustrative menu photography`
          }
          sizes="(max-width: 600px) 90vw, (max-width: 1000px) 45vw, 30vw"
        />
        <SaveButton saveKey={savedFoodKey(food.id)} name={food.name} />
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
            {food.menuItemId && !available ? (
              <Button
                disabled
                aria-label={`${food.name} is ${food.available === false ? "unavailable" : "at a closed kitchen"}`}
              >
                {food.available === false ? "Unavailable" : "Closed"}
              </Button>
            ) : food.menuItemId ? (
              <Button asChild>
                <Link
                  href={`/business/${business.slug}?dish=${encodeURIComponent(food.menuItemId)}#pickup`}
                  aria-label={`Order ${food.name}`}
                >
                  Order <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
              </Button>
            ) : (
              <Button
                disabled={!available}
                onClick={() => addItem(food.id)}
                aria-label={`Add ${food.name} to bag`}
              >
                {available ? "Add to bag" : "Closed"}
                <Plus size={16} aria-hidden="true" />
              </Button>
            )}
          </div>
        </div>
      </article>
    </Card>
  );
}
