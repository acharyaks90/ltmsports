import "server-only";

import { randomUUID } from "node:crypto";
import { and, eq, gt, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { cartItems, carts, categories, coupons, products, productVariants } from "@/lib/db/schema";

import { computeDiscount, isCouponRedeemable } from "./coupons";
import type { CartDto } from "./types";

const CART_DAYS = 30;

export async function addCartItem(sessionId: string, productVariantId: string, quantity: number) {
  return db.transaction(async (tx) => {
    const [variant] = await tx
      .select({
        id: productVariants.id,
        stock: productVariants.stock,
        productId: products.id,
        price: products.price,
      })
      .from(productVariants)
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(
        and(
          eq(productVariants.id, productVariantId),
          eq(productVariants.active, true),
          eq(products.active, true),
        ),
      )
      .limit(1)
      .all();

    if (!variant) throw new Error("This product option is no longer available.");
    if (variant.stock < quantity) throw new Error("The requested quantity is not in stock.");

    let [cart] = await tx
      .select()
      .from(carts)
      .where(and(eq(carts.sessionId, sessionId), eq(carts.status, "active")))
      .limit(1)
      .all();

    const now = new Date();
    if (!cart) {
      cart = {
        id: randomUUID(),
        sessionId,
        userId: null,
        status: "active" as const,
        couponId: null,
        expiresAt: new Date(now.getTime() + CART_DAYS * 24 * 60 * 60 * 1000),
        createdAt: now,
        updatedAt: now,
      };
      await tx.insert(carts).values(cart).run();
    }

    const [existing] = await tx
      .select()
      .from(cartItems)
      .where(
        and(
          eq(cartItems.cartId, cart.id),
          eq(cartItems.productVariantId, productVariantId),
        ),
      )
      .limit(1)
      .all();

    const nextQuantity = (existing?.quantity ?? 0) + quantity;
    if (nextQuantity > variant.stock) throw new Error("Only limited stock remains for this option.");
    if (nextQuantity > 20) throw new Error("A maximum of 20 units is allowed per item.");

    if (existing) {
      await tx.update(cartItems)
        .set({ quantity: nextQuantity, unitPrice: variant.price, updatedAt: now })
        .where(eq(cartItems.id, existing.id))
        .run();
    } else {
      await tx.insert(cartItems)
        .values({
          id: randomUUID(),
          cartId: cart.id,
          productVariantId,
          quantity,
          unitPrice: variant.price,
          createdAt: now,
          updatedAt: now,
        })
        .run();
    }

    await tx.update(carts).set({ updatedAt: now }).where(eq(carts.id, cart.id)).run();
    return { cartId: cart.id, quantity: nextQuantity };
  });
}

// Resolves a default in-stock variant for list/card contexts where no size has been chosen yet.
export async function addProductToCart(sessionId: string, productId: string, quantity: number) {
  const [variant] = await db
    .select({ id: productVariants.id })
    .from(productVariants)
    .where(and(eq(productVariants.productId, productId), eq(productVariants.active, true), gt(productVariants.stock, 0)))
    .orderBy(productVariants.id)
    .limit(1)
    .all();
  if (!variant) throw new Error("This product is currently out of stock.");
  return addCartItem(sessionId, variant.id, quantity);
}

export async function getCart(sessionId: string): Promise<CartDto | null> {
  const [cart] = await db
    .select()
    .from(carts)
    .where(and(eq(carts.sessionId, sessionId), eq(carts.status, "active")))
    .limit(1)
    .all();
  if (!cart) return null;

  const rows = await db
    .select({
      itemId: cartItems.id,
      quantity: cartItems.quantity,
      unitPrice: cartItems.unitPrice,
      productId: products.id,
      productSlug: products.slug,
      productName: products.name,
      brand: products.brand,
      description: products.description,
      price: products.price,
      originalPrice: products.originalPrice,
      rating: products.rating,
      reviewCount: products.reviewCount,
      imageUrl: products.imageUrl,
      categoryId: categories.id,
      categoryName: categories.name,
      categorySlug: categories.slug,
      categoryDescription: categories.description,
      variantId: productVariants.id,
      sku: productVariants.sku,
      size: productVariants.size,
      color: productVariants.color,
      stock: productVariants.stock,
    })
    .from(cartItems)
    .innerJoin(productVariants, eq(cartItems.productVariantId, productVariants.id))
    .innerJoin(products, eq(productVariants.productId, products.id))
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(eq(cartItems.cartId, cart.id))
    .all();

  const items = rows.map((row) => ({
    id: row.itemId,
    quantity: row.quantity,
    unitPrice: row.unitPrice,
    variant: {
      id: row.variantId,
      sku: row.sku,
      size: row.size,
      color: row.color,
      stock: row.stock,
    },
    product: {
      id: row.productId,
      slug: row.productSlug,
      name: row.productName,
      brand: row.brand,
      description: row.description,
      price: row.price,
      originalPrice: row.originalPrice,
      rating: row.rating / 10,
      reviewCount: row.reviewCount,
      imageUrl: row.imageUrl,
      stock: row.stock,
      category: {
        id: row.categoryId,
        name: row.categoryName,
        slug: row.categorySlug,
        description: row.categoryDescription,
      },
    },
  }));

  const subtotal = items.reduce((total, item) => total + item.unitPrice * item.quantity, 0);

  let couponCode: string | null = null;
  let discount = 0;
  if (cart.couponId) {
    const [coupon] = await db.select().from(coupons).where(eq(coupons.id, cart.couponId)).limit(1).all();
    if (coupon && isCouponRedeemable(coupon, subtotal)) {
      couponCode = coupon.code;
      discount = computeDiscount(coupon, subtotal);
    }
  }

  return {
    id: cart.id,
    items,
    itemCount: items.reduce((total, item) => total + item.quantity, 0),
    subtotal,
    couponCode,
    discount,
    total: subtotal - discount,
  };
}

export async function updateCartItem(sessionId: string, itemId: string, quantity: number) {
  return db.transaction(async (tx) => {
    const [item] = await tx
      .select({ id: cartItems.id, stock: productVariants.stock })
      .from(cartItems)
      .innerJoin(carts, eq(cartItems.cartId, carts.id))
      .innerJoin(productVariants, eq(cartItems.productVariantId, productVariants.id))
      .where(
        and(
          eq(cartItems.id, itemId),
          eq(carts.sessionId, sessionId),
          eq(carts.status, "active"),
        ),
      )
      .limit(1)
      .all();
    if (!item) throw new Error("Cart item not found.");
    if (quantity > item.stock) throw new Error("The requested quantity is not in stock.");

    await tx.update(cartItems)
      .set({ quantity, updatedAt: new Date() })
      .where(eq(cartItems.id, item.id))
      .run();
  });
}

export async function removeCartItem(sessionId: string, itemId: string) {
  return db.transaction(async (tx) => {
    const result = await tx
      .delete(cartItems)
      .where(
        and(
          eq(cartItems.id, itemId),
          sql`${cartItems.cartId} in (select ${carts.id} from ${carts} where ${carts.sessionId} = ${sessionId} and ${carts.status} = 'active')`,
        ),
      )
      .run();
    if (result.rowsAffected === 0) throw new Error("Cart item not found.");
  });
}

// Ties the current guest cart to the account and folds in any cart left over from a prior device/session.
export async function linkCartToUser(sessionId: string, userId: string) {
  return db.transaction(async (tx) => {
    const [currentCart] = await tx
      .select()
      .from(carts)
      .where(and(eq(carts.sessionId, sessionId), eq(carts.status, "active")))
      .limit(1)
      .all();

    const [ownedCart] = await tx
      .select()
      .from(carts)
      .where(and(eq(carts.userId, userId), eq(carts.status, "active")))
      .limit(1)
      .all();

    const now = new Date();

    if (ownedCart && currentCart && ownedCart.id !== currentCart.id) {
      const ownedItems = await tx.select().from(cartItems).where(eq(cartItems.cartId, ownedCart.id)).all();
      for (const item of ownedItems) {
        const [existing] = await tx
          .select()
          .from(cartItems)
          .where(and(eq(cartItems.cartId, currentCart.id), eq(cartItems.productVariantId, item.productVariantId)))
          .limit(1)
          .all();
        if (existing) {
          await tx.update(cartItems)
            .set({ quantity: Math.min(existing.quantity + item.quantity, 20), updatedAt: now })
            .where(eq(cartItems.id, existing.id))
            .run();
        } else {
          await tx.insert(cartItems)
            .values({ ...item, id: randomUUID(), cartId: currentCart.id, updatedAt: now })
            .run();
        }
      }
      await tx.update(carts).set({ userId, updatedAt: now }).where(eq(carts.id, currentCart.id)).run();
      await tx.update(carts).set({ status: "expired", updatedAt: now }).where(eq(carts.id, ownedCart.id)).run();
      return;
    }

    if (ownedCart && !currentCart) {
      await tx.update(carts).set({ sessionId, userId, updatedAt: now }).where(eq(carts.id, ownedCart.id)).run();
      return;
    }

    if (currentCart && !currentCart.userId) {
      await tx.update(carts).set({ userId, updatedAt: now }).where(eq(carts.id, currentCart.id)).run();
    }
  });
}
