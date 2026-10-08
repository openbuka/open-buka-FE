import { Star } from "lucide-react";
import { naira } from "@/data/catalog";
import type { Food } from "@/types";

export function FoodDiscount({ food }: { food: Food }) {
  if (!food.originalPrice || food.originalPrice <= food.price) return null;
  const percent = Math.round((1 - food.price / food.originalPrice) * 100);
  return <span className="food-discount">{percent}% off</span>;
}

export function FoodPrice({ food }: { food: Food }) {
  const discounted = food.originalPrice && food.originalPrice > food.price;
  return (
    <span className="food-price">
      <strong>
        <span className="sr-only">
          {discounted ? "Discounted price: " : "Price: "}
        </span>
        {naira(food.price)}
      </strong>
      {food.priceKind === "sample" && (
        <small className="sample-price-note">Sample price</small>
      )}
      {discounted && (
        <del>
          <span className="sr-only">Original price: </span>
          {naira(food.originalPrice!)}
        </del>
      )}
    </span>
  );
}

export function FoodRating({
  food,
}: {
  food: Pick<Food, "rating" | "reviewCount">;
}) {
  if (food.rating === undefined) return null;
  return (
    <span
      className="food-rating"
      role="img"
      aria-label={`Rated ${food.rating.toFixed(1)} out of 5${food.reviewCount ? ` from ${food.reviewCount} demo reviews` : ""}`}
      title="Illustrative dish rating"
    >
      <Star size={15} fill="currentColor" aria-hidden="true" />
      <strong aria-hidden="true">{food.rating.toFixed(1)}</strong>
      {food.reviewCount !== undefined && (
        <span aria-hidden="true">({food.reviewCount})</span>
      )}
    </span>
  );
}
