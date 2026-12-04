import "server-only";
import { createHash } from "node:crypto";
import { storefrontDishKey } from "@/lib/wishlist";
import type { PublicStorefront } from "@/lib/vendor-storefront";
import type { Business, Food } from "@/types";

// The catalogue sends image URLs. Image bytes are served only for published dishes and kitchens.
export function storefrontWithImageUrls(
  store: PublicStorefront,
): PublicStorefront {
  function imageUrl(key: string, photo: string | null) {
    if (!photo) return null;
    const revision = createHash("sha256")
      .update(photo)
      .digest("hex")
      .slice(0, 12);
    return `/business/${store.slug}/photos/${encodeURIComponent(key)}?v=${revision}`;
  }
  return {
    ...store,
    coverPhoto: imageUrl("cover", store.coverPhoto),
    menu: store.menu.map((dish) => ({
      ...dish,
      photo: imageUrl(dish.id, dish.photo),
    })),
  };
}

const businessTypes: Record<PublicStorefront["vendorType"], Business["type"]> =
  {
    restaurant: "restaurant",
    "home-cook": "home-kitchen",
    "soup-vendor": "soup-vendor",
    caterer: "caterer",
    "food-brand": "food-brand",
  };

export function storefrontKitchen(store: PublicStorefront): Business {
  return {
    id: store.slug,
    slug: store.slug,
    name: store.businessName,
    type: businessTypes[store.vendorType],
    city: store.city,
    location: store.neighbourhood || store.outletName,
    description: store.story,
    categories: [...new Set(store.menu.map((dish) => dish.category))],
    image:
      store.coverPhoto || store.menu.find((dish) => dish.photo)?.photo || "",
    price: store.menu.length
      ? Math.min(...store.menu.map((dish) => dish.price))
      : undefined,
    published: true,
    pickup: true,
    open: store.open,
    verified: store.verified,
  };
}

export function storefrontDishes(store: PublicStorefront): Food[] {
  return store.menu.map((dish) => ({
    id: storefrontDishKey(store.slug, dish.id),
    businessId: store.slug,
    name: dish.name,
    description: dish.description,
    price: dish.price,
    image: dish.photo || "",
    category: dish.category,
    moods: [],
    menuItemId: dish.id,
    available: dish.available,
  }));
}
