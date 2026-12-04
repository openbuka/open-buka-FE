"use client";

import { Button } from "@/components/ui/button";
import { WishlistHeart } from "@/components/ui/wishlist-heart";
import { useApp } from "@/components/providers";

export function SaveButton({
  saveKey,
  name,
}: {
  saveKey: string;
  name: string;
}) {
  const { saved, toggleSave } = useApp();
  const isSaved = saved.includes(saveKey);

  return (
    <Button
      type="button"
      variant="plain"
      className="save-button"
      aria-label={`${isSaved ? "Unsave" : "Save"} ${name}`}
      aria-pressed={isSaved}
      onClick={() => toggleSave(saveKey)}
    >
      <WishlistHeart size={18} saved={isSaved} />
    </Button>
  );
}
