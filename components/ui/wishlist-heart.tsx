import { Heart } from "lucide-react";

export function WishlistHeart({
  saved,
  size,
}: {
  saved: boolean;
  size: number;
}) {
  return (
    <Heart
      size={size}
      className={saved ? "wishlist-heart-saved" : undefined}
      aria-hidden="true"
    />
  );
}
