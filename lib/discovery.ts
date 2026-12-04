import { businesses, discoveryFoods, foods } from "@/data/catalog";
import { cuisineRegions, regionMatches } from "@/data/regions";
import { canAddToBag } from "@/lib/ordering";
import type { Business, CuisineRegion, DiscoveryFood, Food } from "@/types";
export type Filters = {
  query: string;
  city: string;
  category: string;
  region: CuisineRegion | "";
  maxPrice: number;
  minRating: number;
  maxDistance: number;
  open: boolean;
  delivery: boolean;
  pickup: boolean;
  verified: boolean;
  isNew: boolean;
  type: string;
};
export const defaultFilters: Filters = {
  query: "",
  city: "",
  category: "",
  region: "",
  maxPrice: 0,
  minRating: 0,
  maxDistance: 0,
  open: false,
  delivery: false,
  pickup: false,
  verified: false,
  isNew: false,
  type: "",
};
// Match everyday typing against editorial punctuation (Mama T's / Mama T’s).
function normalizeSearch(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase()
    .replace(/[’'`]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}
function matchesQuery(query: string, values: (string | undefined)[]) {
  const text = normalizeSearch(values.join(" "));
  return !query || query.split(/\s+/).every((word) => text.includes(word));
}
function matchesFoodCategory(
  food: DiscoveryFood,
  business: Business,
  category: string,
) {
  if (!category || food.category === category) return true;
  if (category === "Local") return Boolean(food.regions?.length);
  if (category === "Amala") return /amala/i.test(food.name);
  if (category === "Home Cooking")
    return ["home-kitchen", "chef", "buka"].includes(business.type);
  if (category === "Catering") return business.type === "caterer";
  return false;
}
function matchesDishFilters(
  food: DiscoveryFood,
  business: Business,
  filters: Filters,
) {
  return (
    (!filters.region ||
      regionMatches(food.regions, filters.region) ||
      regionMatches(business.regions, filters.region)) &&
    (!filters.maxPrice ||
      (typeof food.price === "number" && food.price <= filters.maxPrice))
  );
}
export function filterBusinesses(
  filters: Filters,
  collection: Business[] = businesses,
  dishes: DiscoveryFood[] = discoveryFoods,
) {
  const q = normalizeSearch(filters.query);
  return collection.filter((b) => {
    const menu = dishes.filter((f) => f.businessId === b.id);
    const searchable = normalizeSearch(
      [
        b.name,
        b.description,
        b.location,
        b.city,
        b.chef,
        ...b.categories,
        ...menu.map((f) => f.name),
      ].join(" "),
    );
    return (
      (!q || q.split(/\s+/).every((word) => searchable.includes(word))) &&
      (!filters.city || b.city === filters.city) &&
      (!filters.category ||
        b.categories.includes(filters.category) ||
        menu.some((f) => f.category === filters.category)) &&
      ((!filters.region && !filters.maxPrice) ||
        menu.some(
          (f) =>
            matchesDishFilters(f, b, filters) &&
            (!filters.region || matchesFoodCategory(f, b, filters.category)),
        )) &&
      (!filters.minRating ||
        (b.rating !== undefined && b.rating >= filters.minRating)) &&
      (!filters.maxDistance ||
        (b.distance !== undefined && b.distance <= filters.maxDistance)) &&
      (!filters.open || b.open) &&
      (!filters.delivery || b.delivery) &&
      (!filters.pickup || b.pickup) &&
      (!filters.verified || b.verified) &&
      (!filters.isNew || b.isNew) &&
      (!filters.type || b.type === filters.type)
    );
  });
}
export function filterFoods(
  filters: Filters,
  kitchens: Business[] = businesses,
  dishes: DiscoveryFood[] = discoveryFoods,
): DiscoveryFood[] {
  const eligibleBusinesses = filterBusinesses(
    {
      ...filters,
      query: "",
      category: "",
      region: "",
      maxPrice: 0,
      minRating: 0,
    },
    kitchens,
    dishes,
  );
  const query = normalizeSearch(filters.query);
  return dishes.filter((food) => {
    const business = eligibleBusinesses.find((b) => b.id === food.businessId);
    if (!business) return false;
    const regions = [...(food.regions || []), ...(business.regions || [])];
    return (
      matchesDishFilters(food, business, filters) &&
      (!filters.minRating ||
        (food.rating !== undefined && food.rating >= filters.minRating)) &&
      matchesFoodCategory(food, business, filters.category) &&
      matchesQuery(query, [
        food.name,
        food.description,
        food.category,
        business.name,
        business.chef,
        business.location,
        business.city,
        ...cuisineRegions
          .filter((region) => regionMatches(regions, region.value))
          .map((region) => region.label),
      ])
    );
  });
}
export function recommendationCandidates(
  budget: number,
  mood: string,
  nearby: boolean,
  city: string,
): Food[] {
  return foods.filter((f) => {
    const b = businesses.find((b) => b.id === f.businessId)!;
    return (
      f.price <= budget &&
      f.moods.includes(mood) &&
      canAddToBag(b) &&
      b.city === city &&
      (!nearby || (b.distance !== undefined && b.distance <= 3))
    );
  });
}
