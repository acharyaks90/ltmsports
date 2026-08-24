import "server-only";

import { randomUUID } from "node:crypto";
import { asc, desc, eq, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { categories, orders, products, productVariants } from "@/lib/db/schema";

export async function getAdminDashboard() {
  const [{ productCount }] = await db.select({ productCount: sql<number>`count(*)` }).from(products).all();
  const [{ orderCount }] = await db.select({ orderCount: sql<number>`count(*)` }).from(orders).all();
  const [{ lowStockCount }] = await db
    .select({ lowStockCount: sql<number>`count(*)` })
    .from(productVariants)
    .where(sql`${productVariants.stock} <= 5`)
    .all();
  return { productCount: Number(productCount), orderCount: Number(orderCount), lowStockCount: Number(lowStockCount) };
}

export async function getAdminProducts() {
  return db
    .select({
      id: products.id,
      slug: products.slug,
      name: products.name,
      brand: products.brand,
      category: categories.name,
      price: products.price,
      active: products.active,
      stock: sql<number>`coalesce(sum(${productVariants.stock}), 0)`,
      updatedAt: products.updatedAt,
    })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .leftJoin(productVariants, eq(productVariants.productId, products.id))
    .groupBy(products.id, categories.id)
    .orderBy(desc(products.updatedAt), asc(products.name))
    .all();
}

export async function getAdminProduct(id: string) {
  const [product] = await db.select().from(products).where(eq(products.id, id)).limit(1).all();
  return product ?? null;
}

export interface AdminProductInput {
  id?: string;
  slug: string;
  categoryId: string;
  name: string;
  brand: string;
  description: string;
  price: number;
  originalPrice: number | null;
  rating: number;
  reviewCount: number;
  imageUrl: string;
  active: boolean;
  sku: string;
  stock: number;
}

export async function saveAdminProduct(input: AdminProductInput) {
  const now = new Date();
  if (input.id) {
    const result = await db
      .update(products)
      .set({
        slug: input.slug,
        categoryId: input.categoryId,
        name: input.name,
        brand: input.brand,
        description: input.description,
        price: input.price,
        originalPrice: input.originalPrice,
        rating: input.rating,
        reviewCount: input.reviewCount,
        imageUrl: input.imageUrl,
        active: input.active,
        updatedAt: now,
      })
      .where(eq(products.id, input.id))
      .run();
    if (result.rowsAffected === 0) throw new Error("Product not found.");
    return input.id;
  }

  const productId = randomUUID();
  await db.transaction(async (tx) => {
    await tx.insert(products)
      .values({
        id: productId,
        slug: input.slug,
        categoryId: input.categoryId,
        name: input.name,
        brand: input.brand,
        description: input.description,
        price: input.price,
        originalPrice: input.originalPrice,
        rating: input.rating,
        reviewCount: input.reviewCount,
        imageUrl: input.imageUrl,
        active: input.active,
        createdAt: now,
        updatedAt: now,
      })
      .run();
    await tx.insert(productVariants)
      .values({
        id: randomUUID(),
        productId,
        sku: input.sku,
        size: "One Size",
        color: "Default",
        stock: input.stock,
        active: true,
        createdAt: now,
        updatedAt: now,
      })
      .run();
  });
  return productId;
}
