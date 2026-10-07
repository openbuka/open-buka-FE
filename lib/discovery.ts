import { businesses, foods } from "@/data/catalog";
import type { Business, Food } from "@/types";
export type Filters = {
  query: string;
  city: string;
  category: string;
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
export function filterBusinesses(
  filters: Filters,
  collection: Business[] = businesses,
) {
  const q = normalizeSearch(filters.query);
  return collection.filter((b) => {
    const menu = foods.filter((f) => f.businessId === b.id);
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
      (!filters.category || b.categories.includes(filters.category)) &&
      (!filters.maxPrice || menu.some((f) => f.price <= filters.maxPrice)) &&
      b.rating >= filters.minRating &&
      (!filters.maxDistance || b.distance <= filters.maxDistance) &&
      (!filters.open || b.open) &&
      (!filters.delivery || b.delivery) &&
      (!filters.pickup || b.pickup) &&
      (!filters.verified || b.verified) &&
      (!filters.isNew || b.isNew) &&
      (!filters.type || b.type === filters.type)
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
      b.open &&
      b.city === city &&
      (!nearby || b.distance <= 3)
    );
  });
}
