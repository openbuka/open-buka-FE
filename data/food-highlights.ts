import type { Food } from "@/types";

// Illustrative offers and dish ratings for fictional demo kitchens only.
// Food.price remains the current payable price throughout discovery and checkout.
export const foodHighlights: Record<
  string,
  Pick<Food, "originalPrice" | "rating" | "reviewCount">
> = {
  "mama-t-0": { originalPrice: 6000, rating: 4.9, reviewCount: 128 },
  "mama-t-1": { rating: 4.8, reviewCount: 76 },
  "mama-t-2": { rating: 4.7, reviewCount: 94 },
  "mama-t-3": { rating: 4.8, reviewCount: 52 },
  "suya-0": { originalPrice: 6250, rating: 4.9, reviewCount: 112 },
  "suya-1": { rating: 4.8, reviewCount: 83 },
  "suya-2": { rating: 4.6, reviewCount: 31 },
  "buka-0": { rating: 4.9, reviewCount: 96 },
  "buka-1": { rating: 4.8, reviewCount: 68 },
  "crumb-0": { rating: 4.7, reviewCount: 54 },
  "crumb-1": { originalPrice: 5000, rating: 4.8, reviewCount: 47 },
  "crumb-2": { rating: 4.6, reviewCount: 29 },
  "green-0": { originalPrice: 6000, rating: 4.8, reviewCount: 63 },
  "green-1": { rating: 4.7, reviewCount: 38 },
  "aisha-0": { rating: 4.9, reviewCount: 57 },
  "zobo-0": { rating: 4.8, reviewCount: 81 },
  "zobo-1": { rating: 4.7, reviewCount: 34 },
  "burger-0": { rating: 4.6, reviewCount: 72 },
  "lagos-0": { originalPrice: 5000, rating: 4.9, reviewCount: 105 },
  "lekki-0": { rating: 4.8, reviewCount: 61 },
  "lekki-1": { rating: 4.7, reviewCount: 43 },
  "caterer-0": { rating: 4.9, reviewCount: 26 },
};
