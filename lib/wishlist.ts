// Saved kitchens keep their original IDs in openbuka-v1.
export function savedFoodKey(foodId: string) {
  return `food:${foodId}`;
}

// Published outlets use permanent slugs. Their menu IDs are local to each outlet.
export function storefrontDishKey(slug: string, itemId: string) {
  return `${slug}:${itemId}`;
}

export function isStorefrontWishlistKey(key: string) {
  return /^(?:kitchen-[a-z0-9-]+|food:kitchen-[a-z0-9-]+:[a-zA-Z0-9-]+)$/.test(
    key,
  );
}
