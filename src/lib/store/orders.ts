import "server-only";

import { createHash, randomBytes, randomUUID } from "node:crypto";
import { and, desc, eq, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { cartItems, carts, coupons, orderItems, orders, products, productVariants } from "@/lib/db/schema";
import type { PaymentDetails } from "@/lib/payments/razorpay";

import { computeDiscount, isCouponRedeemable } from "./coupons";

export interface GuestDetails {
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  postalCode: string;
}

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createGuestOrder(sessionId: string, guest: GuestDetails, userId: string, payment: PaymentDetails) {
  return db.transaction(async (tx) => {
    const [cart] = await tx
      .select()
      .from(carts)
      .where(and(eq(carts.sessionId, sessionId), eq(carts.status, "active")))
      .limit(1)
      .all();
    if (!cart) throw new Error("Your cart is empty or has expired.");

    const items = await tx
      .select({
        productId: products.id,
        variantId: productVariants.id,
        productName: products.name,
        brand: products.brand,
        imageUrl: products.imageUrl,
        price: products.price,
        active: products.active,
        variantActive: productVariants.active,
        sku: productVariants.sku,
        size: productVariants.size,
        color: productVariants.color,
        stock: productVariants.stock,
        quantity: cartItems.quantity,
      })
      .from(cartItems)
      .innerJoin(productVariants, eq(cartItems.productVariantId, productVariants.id))
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(eq(cartItems.cartId, cart.id))
      .all();

    if (!items.length) throw new Error("Your cart is empty.");
    for (const item of items) {
      if (!item.active || !item.variantActive) throw new Error(`${item.productName} is no longer available.`);
      if (item.stock < item.quantity) throw new Error(`Only ${item.stock} units of ${item.productName} remain.`);
    }

    const subtotal = items.reduce((total, item) => total + item.price * item.quantity, 0);

    let couponCode: string | null = null;
    let discount = 0;
    if (cart.couponId) {
      const [coupon] = await tx.select().from(coupons).where(eq(coupons.id, cart.couponId)).limit(1).all();
      if (coupon && isCouponRedeemable(coupon, subtotal)) {
        couponCode = coupon.code;
        discount = computeDiscount(coupon, subtotal);
        await tx.update(coupons)
          .set({ redemptionCount: sql`${coupons.redemptionCount} + 1`, updatedAt: new Date() })
          .where(eq(coupons.id, coupon.id))
          .run();
      }
    }

    const publicToken = randomBytes(32).toString("base64url");
    const orderId = randomUUID();
    const now = new Date();
    const orderNumber = `SN-${now.toISOString().slice(0, 10).replaceAll("-", "")}-${randomBytes(3).toString("hex").toUpperCase()}`;

    await tx.insert(orders)
      .values({
        id: orderId,
        publicTokenHash: hashToken(publicToken),
        sessionId,
        userId,
        orderNumber,
        status: "confirmed",
        ...guest,
        subtotal,
        delivery: 0,
        couponCode,
        discount,
        total: subtotal - discount,
        paymentProvider: payment.provider,
        paymentStatus: "paid",
        razorpayOrderId: payment.orderId,
        razorpayPaymentId: payment.paymentId,
        razorpaySignature: payment.signature,
        createdAt: now,
        updatedAt: now,
      })
      .run();


    await tx.insert(orderItems)
      .values(
        items.map((item) => ({
          id: randomUUID(),
          orderId,
          productId: item.productId,
          productVariantId: item.variantId,
          productName: item.productName,
          brand: item.brand,
          sku: item.sku,
          size: item.size,
          color: item.color,
          imageUrl: item.imageUrl,
          quantity: item.quantity,
          unitPrice: item.price,
          lineTotal: item.price * item.quantity,
        })),
      )
      .run();

    for (const item of items) {
      await tx.update(productVariants)
        .set({ stock: sql`${productVariants.stock} - ${item.quantity}`, updatedAt: now })
        .where(and(eq(productVariants.id, item.variantId), sql`${productVariants.stock} >= ${item.quantity}`))
        .run();
    }

    await tx.update(carts).set({ status: "completed", updatedAt: now }).where(eq(carts.id, cart.id)).run();
    return { publicToken, orderNumber };
  });
}

export async function getOrderByPublicToken(publicToken: string) {
  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.publicTokenHash, hashToken(publicToken)))
    .limit(1)
    .all();
  if (!order) return null;

  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id))
    .all();
  return { ...order, items };
}

export async function getOrdersByUserId(userId: string) {
  return db.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt)).all();
}

export async function getOrderForUser(orderId: string, userId: string) {
  const [order] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.id, orderId), eq(orders.userId, userId)))
    .limit(1)
    .all();
  if (!order) return null;

  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id)).all();
  return { ...order, items };
}
