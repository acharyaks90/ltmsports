"use client";

import { Heart } from "lucide-react";
import { useState, useTransition } from "react";

import { toggleWishlistAction } from "@/app/actions/wishlist";

export function WishlistButton({
  productId,
  initialWishlisted,
  className,
  size = 16,
}: {
  productId: string;
  initialWishlisted: boolean;
  className?: string;
  size?: number;
}) {
  const [wishlisted, setWishlisted] = useState(initialWishlisted);
  const [pending, startTransition] = useTransition();

  const toggle = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    const next = !wishlisted;
    setWishlisted(next); // optimistic
    startTransition(async () => {
      const result = await toggleWishlistAction({ productId });
      setWishlisted(result.ok ? result.inWishlist : !next);
    });
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
      aria-pressed={wishlisted}
      className={
        className ??
        "flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur hover:bg-black/60 disabled:opacity-60"
      }
    >
      <Heart size={size} className={wishlisted ? "fill-primary text-primary" : ""} />
    </button>
  );
}
