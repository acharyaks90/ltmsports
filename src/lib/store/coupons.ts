import "server-only";

import { and, asc, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { cartItems, carts, coupons } from "@/lib/db/schema";

type Coupon = typeof coupons.$inferSelect;
export type { Coupon };

// A coupon is redeemable if it's active, within its date window, under its redemption cap, and the cart meets its minimum.
export function isCouponRedeemable(coupon: Coupon, subtotal: number, now = new Date()) {
  if (!coupon.active) return false;
  if (coupon.startsAt && coupon.startsAt > now) return false;
  if (coupon.expiresAt && coupon.expiresAt < now) return false;
  if (coupon.maxRedemptions !== null && coupon.redemptionCount >= coupon.maxRedemptions) return false;
  if (subtotal < coupon.minSubtotal) return false;
  return true;
}

export function computeDiscount(coupon: Coupon, subtotal: number) {
  const raw =
    coupon.discountType === "percent"
      ? Math.round((subtotal * coupon.discountValue) / 100)
      : coupon.discountValue;
  const capped = coupon.maxDiscount !== null ? Math.min(raw, coupon.maxDiscount) : raw;
  return Math.max(0, Math.min(capped, subtotal));
}

// Coupons worth advertising on the storefront right now (active, within their date window, redemptions left).
// Ordered oldest-first so the banner's "primary" pick (first result) is stable across requests.
export async function getActiveCoupons() {
  const now = new Date();
  const rows = await db
    .select()
    .from(coupons)
    .where(eq(coupons.active, true))
    .orderBy(asc(coupons.createdAt))
    .all();
  return rows.filter(
    (coupon) =>
      (!coupon.startsAt || coupon.startsAt <= now) &&
      (!coupon.expiresAt || coupon.expiresAt >= now) &&
      (coupon.maxRedemptions === null || coupon.redemptionCount < coupon.maxRedemptions),
  );
}

export async function applyCouponToCart(sessionId: string, rawCode: string) {
  const code = rawCode.trim().toUpperCase();
  if (!code) throw new Error("Enter a coupon code.");

  return db.transaction(async (tx) => {
    const [cart] = await tx
      .select()
      .from(carts)
      .where(and(eq(carts.sessionId, sessionId), eq(carts.status, "active")))
      .limit(1)
      .all();
    if (!cart) throw new Error("Your cart session has expired.");

    const [coupon] = await tx.select().from(coupons).where(eq(coupons.code, code)).limit(1).all();
    if (!coupon) throw new Error("This coupon code is invalid.");

    const subtotal = await cartSubtotal(tx, cart.id);
    if (!isCouponRedeemable(coupon, subtotal)) {
      throw new Error("This coupon can't be applied to your cart right now.");
    }

    await tx.update(carts).set({ couponId: coupon.id, updatedAt: new Date() }).where(eq(carts.id, cart.id)).run();
    return { code: coupon.code, discount: computeDiscount(coupon, subtotal) };
  });
}

export async function removeCouponFromCart(sessionId: string) {
  return db.transaction(async (tx) => {
    const [cart] = await tx
      .select()
      .from(carts)
      .where(and(eq(carts.sessionId, sessionId), eq(carts.status, "active")))
      .limit(1)
      .all();
    if (!cart) throw new Error("Your cart session has expired.");

    await tx.update(carts).set({ couponId: null, updatedAt: new Date() }).where(eq(carts.id, cart.id)).run();
  });
}

async function cartSubtotal(tx: Parameters<Parameters<typeof db.transaction>[0]>[0], cartId: string) {
  const items = await tx
    .select({ quantity: cartItems.quantity, unitPrice: cartItems.unitPrice })
    .from(cartItems)
    .where(eq(cartItems.cartId, cartId))
    .all();
  return items.reduce((total, item) => total + item.unitPrice * item.quantity, 0);
}
