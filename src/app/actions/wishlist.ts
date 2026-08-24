"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getOrCreateAnonymousSession } from "@/lib/store/session";
import { toggleWishlistItem } from "@/lib/store/wishlist";

const toggleWishlistSchema = z.object({ productId: z.string().min(1).max(100) });

export async function toggleWishlistAction(input: unknown) {
  const result = toggleWishlistSchema.safeParse(input);
  if (!result.success) return { ok: false, inWishlist: false, message: "Could not update your wishlist." };

  try {
    const session = await getOrCreateAnonymousSession();
    const { inWishlist } = await toggleWishlistItem(session.id, result.data.productId);
    revalidatePath("/wishlist");
    return { ok: true, inWishlist, message: inWishlist ? "Saved to wishlist." : "Removed from wishlist." };
  } catch (error) {
    return {
      ok: false,
      inWishlist: false,
      message: error instanceof Error ? error.message : "Could not update your wishlist.",
    };
  }
}
