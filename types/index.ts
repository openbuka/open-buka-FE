export type CuisineRegion =
  | "northern"
  | "southern"
  | "north-west"
  | "north-east"
  | "north-central"
  | "south-west"
  | "south-east"
  | "south-south";

export type Business = {
  id: string;
  slug: string;
  name: string;
  type:
    | "restaurant"
    | "buka"
    | "home-kitchen"
    | "bakery"
    | "chef"
    | "caterer"
    | "soup-vendor"
    | "food-brand"
    | "food-truck"
    | "drinks";
  description: string;
  location: string;
  city: string;
  rating?: number;
  reviewCount?: number;
  deliveryTime?: string;
  price?: number;
  image: string;
  verified: boolean;
  trending?: boolean;
  pick?: boolean;
  hidden?: boolean;
  isNew?: boolean;
  open?: boolean;
  delivery?: boolean;
  pickup?: boolean;
  demoOrdering?: { pickup: boolean; delivery: boolean };
  distance?: number;
  categories: string[];
  published?: boolean;
  regions?: CuisineRegion[];
  chef?: string;
  listing?: {
    address: string;
    phone: string;
    source: string;
    photos: { image: string; caption: string }[];
  };
};
export type Food = {
  id: string;
  businessId: string;
  name: string;
  description: string;
  price: number;
  originalPrice?: number;
  rating?: number;
  reviewCount?: number;
  image: string;
  category: string;
  moods: string[];
  regions?: CuisineRegion[];
  source?: string;
  priceKind?: "sample";
  menuItemId?: string;
  available?: boolean;
};
export type DiscoveryFood = Food;
export type Story = {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  minutes: number;
  image: string;
  body: string[];
  businessSlug: string;
};
export type CartItem = { foodId: string; quantity: number };
