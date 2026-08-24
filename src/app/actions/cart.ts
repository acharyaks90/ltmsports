"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { addCartItem, addProductToCart, removeCartItem, updateCartItem } from "@/lib/store/cart";
import { applyCouponToCart, removeCouponFromCart } from "@/lib/store/coupons";
import { getCurrentAnonymousSession, getOrCreateAnonymousSession } from "@/lib/store/session";

const addCartItemSchema = z.object({
  productVariantId: z.string().min(1).max(100),
  quantity: z.number().int().min(1).max(20),
});

export async function addToCartAction(input: unknown) {
  const result = addCartItemSchema.safeParse(input);
  if (!result.success) return { ok: false, message: "Choose a valid option and quantity." };

  try {
    const session = await getOrCreateAnonymousSession();
    await addCartItem(session.id, result.data.productVariantId, result.data.quantity);
    revalidatePath("/cart");
    return { ok: true, message: "Added to cart." };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Could not add this item to the cart.",
    };
  }
}

const cartItemSchema = z.object({
  itemId: z.string().uuid(),
  quantity: z.number().int().min(1).max(20),
});

const quickAddSchema = z.object({
  productId: z.string().min(1).max(100),
  quantity: z.number().int().min(1).max(20).default(1),
});

export async function quickAddToCartAction(input: unknown) {
  const result = quickAddSchema.safeParse(input);
  if (!result.success) return { ok: false, message: "Could not add this item to the cart." };

  try {
    const session = await getOrCreateAnonymousSession();
    await addProductToCart(session.id, result.data.productId, result.data.quantity);
    revalidatePath("/cart");
    revalidatePath("/checkout");
    return { ok: true, message: "Added to cart." };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Could not add this item to the cart.",
    };
  }
}

export async function updateCartItemAction(input: unknown) {
  const result = cartItemSchema.safeParse(input);
  if (!result.success) return { ok: false, message: "Invalid cart update." };
  const session = await getCurrentAnonymousSession();
  if (!session) return { ok: false, message: "Your cart session has expired." };
  try {
    await updateCartItem(session.id, result.data.itemId, result.data.quantity);
    revalidatePath("/cart");
    return { ok: true, message: "Cart updated." };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "Could not update the cart." };
  }
}

export async function removeCartItemAction(input: unknown) {
  const result = z.object({ itemId: z.string().uuid() }).safeParse(input);
  if (!result.success) return { ok: false, message: "Invalid cart item." };
  const session = await getCurrentAnonymousSession();
  if (!session) return { ok: false, message: "Your cart session has expired." };
  try {
    await removeCartItem(session.id, result.data.itemId);
    revalidatePath("/cart");
    return { ok: true, message: "Item removed." };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "Could not remove the item." };
  }
}

const applyCouponSchema = z.object({ code: z.string().trim().min(1).max(40) });

export async function applyCouponAction(input: unknown) {
  const result = applyCouponSchema.safeParse(input);
  if (!result.success) return { ok: false, message: "Enter a coupon code." };
  const session = await getCurrentAnonymousSession();
  if (!session) return { ok: false, message: "Your cart session has expired." };
  try {
    const { code } = await applyCouponToCart(session.id, result.data.code);
    revalidatePath("/cart");
    revalidatePath("/checkout");
    return { ok: true, message: `Coupon ${code} applied.` };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "Could not apply this coupon." };
  }
}

export async function removeCouponAction() {
  const session = await getCurrentAnonymousSession();
  if (!session) return { ok: false, message: "Your cart session has expired." };
  try {
    await removeCouponFromCart(session.id);
    revalidatePath("/cart");
    revalidatePath("/checkout");
    return { ok: true, message: "Coupon removed." };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "Could not remove this coupon." };
  }
}
