import "server-only";

import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { wishlistItems } from "@/lib/db/schema";

import { getProductsByIds } from "./catalog";
import type { ProductDto } from "./types";

export async function getWishlistProductIds(sessionId: string): Promise<Set<string>> {
  const rows = await db
    .select({ productId: wishlistItems.productId })
    .from(wishlistItems)
    .where(eq(wishlistItems.sessionId, sessionId))
    .all();
  return new Set(rows.map((row) => row.productId));
}

export async function getWishlist(sessionId: string): Promise<ProductDto[]> {
  return getProductsByIds([...(await getWishlistProductIds(sessionId))]);
}

export async function toggleWishlistItem(sessionId: string, productId: string): Promise<{ inWishlist: boolean }> {
  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select({ id: wishlistItems.id })
      .from(wishlistItems)
      .where(and(eq(wishlistItems.sessionId, sessionId), eq(wishlistItems.productId, productId)))
      .limit(1)
      .all();

    if (existing) {
      await tx.delete(wishlistItems).where(eq(wishlistItems.id, existing.id)).run();
      return { inWishlist: false };
    }

    await tx.insert(wishlistItems).values({ id: randomUUID(), sessionId, productId }).run();
    return { inWishlist: true };
  });
}
