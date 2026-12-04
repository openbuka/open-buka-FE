"use client";

import { useApp } from "@/components/providers";
import { Button } from "@/components/ui/button";
import { WishlistHeart } from "@/components/ui/wishlist-heart";

export function SaveKitchenButton({ id }: { id: string }) {
  const { saved, toggleSave } = useApp();
  const selected = saved.includes(id);
  return (
    <Button
      variant="secondary"
      aria-pressed={selected}
      onClick={() => toggleSave(id)}
    >
      <WishlistHeart size={16} saved={selected} />
      {selected ? "Saved" : "Save place"}
    </Button>
  );
}
