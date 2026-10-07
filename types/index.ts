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
    | "food-truck"
    | "drinks";
  description: string;
  location: string;
  city: string;
  rating: number;
  reviewCount: number;
  deliveryTime: string;
  price: number;
  image: string;
  verified: boolean;
  trending?: boolean;
  pick?: boolean;
  hidden?: boolean;
  isNew?: boolean;
  open: boolean;
  delivery: boolean;
  pickup: boolean;
  distance: number;
  categories: string[];
  chef: string;
};
export type Food = {
  id: string;
  businessId: string;
  name: string;
  description: string;
  price: number;
  image: string;
  category: string;
  moods: string[];
};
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
