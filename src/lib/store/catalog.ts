import "server-only";

import { and, asc, desc, eq, inArray, like, or, sql, type SQL } from "drizzle-orm";

import { db } from "@/lib/db";
import {
  categories,
  products,
  productVariants,
  recommendationGroupItems,
  recommendationGroups,
} from "@/lib/db/schema";

import { CommerceCatalogClient, type CatalogRepository } from "@/../packages/commerce-core/src/catalog";
import type { CatalogFilters, CategoryDto, ProductDto, RecommendationGroupDto } from "@/../packages/commerce-core/src/types";

const stockTotal = sql<number>`coalesce(sum(case when ${productVariants.active} = 1 then ${productVariants.stock} else 0 end), 0)`;

function productRowToDto(row: {
  id: string;
  slug: string;
  name: string;
  brand: string;
  description: string;
  price: number;
  originalPrice: number | null;
  rating: number;
  reviewCount: number;
  imageUrl: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  categoryDescription: string;
  stock: number;
}): ProductDto {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    brand: row.brand,
    description: row.description,
    price: row.price,
    originalPrice: row.originalPrice,
    rating: row.rating / 10,
    reviewCount: row.reviewCount,
    imageUrl: row.imageUrl,
    stock: Number(row.stock),
    category: {
      id: row.categoryId,
      name: row.categoryName,
      slug: row.categorySlug,
      description: row.categoryDescription,
    },
  };
}

const productSelection = {
  id: products.id,
  slug: products.slug,
  name: products.name,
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
  stock: stockTotal,
};

const commerceCatalogRepository: CatalogRepository = {
  async getCategories() {
    return db
      .select({
        id: categories.id,
        name: categories.name,
        slug: categories.slug,
        description: categories.description,
      })
      .from(categories)
      .where(eq(categories.active, true))
      .orderBy(asc(categories.name));
  },

  async getBrands() {
    const rows = await db
      .selectDistinct({ brand: products.brand })
      .from(products)
      .where(eq(products.active, true))
      .orderBy(asc(products.brand));
    return rows.map((row) => row.brand);
  },

  async getCatalogProducts(filters: CatalogFilters = {}) {
    const pageSize = Math.min(Math.max(filters.pageSize ?? 12, 1), 48);
    const page = Math.max(filters.page ?? 1, 1);
    const conditions: SQL[] = [eq(products.active, true), eq(categories.active, true)];

    if (filters.search?.trim()) {
      const search = `%${filters.search.trim()}%`;
      const searchCondition = or(like(products.name, search), like(products.brand, search));
      if (searchCondition) conditions.push(searchCondition);
    }
    if (filters.category) conditions.push(eq(categories.slug, filters.category));
    if (filters.brand) conditions.push(eq(products.brand, filters.brand));
    if (filters.minPrice !== undefined) conditions.push(sql`${products.price} >= ${filters.minPrice}`);
    if (filters.maxPrice !== undefined) conditions.push(sql`${products.price} <= ${filters.maxPrice}`);

    const orderBy =
      filters.sort === "price-asc"
        ? asc(products.price)
        : filters.sort === "price-desc"
          ? desc(products.price)
          : filters.sort === "rating"
            ? desc(products.rating)
            : filters.sort === "name"
              ? asc(products.name)
              : asc(products.createdAt);

    const rows = await db
      .select(productSelection)
      .from(products)
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .leftJoin(productVariants, eq(productVariants.productId, products.id))
      .where(and(...conditions))
      .groupBy(products.id, categories.id)
      .having(filters.inStock ? sql`${stockTotal} > 0` : undefined)
      .orderBy(orderBy)
      .limit(pageSize)
      .offset((page - 1) * pageSize);

    let total: number;
    if (filters.inStock) {
      const inStockRows = await db
        .select({ id: products.id })
        .from(products)
        .innerJoin(categories, eq(products.categoryId, categories.id))
        .leftJoin(productVariants, eq(productVariants.productId, products.id))
        .where(and(...conditions))
        .groupBy(products.id)
        .having(sql`${stockTotal} > 0`);
      total = inStockRows.length;
    } else {
      const [countRow] = await db
        .select({ count: sql<number>`count(distinct ${products.id})` })
        .from(products)
        .innerJoin(categories, eq(products.categoryId, categories.id))
        .where(and(...conditions));
      total = Number(countRow?.count ?? 0);
    }

    return {
      products: rows.map(productRowToDto),
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
  },

  async getProductBySlug(slug) {
    const [row] = await db
      .select(productSelection)
      .from(products)
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .leftJoin(productVariants, eq(productVariants.productId, products.id))
      .where(and(eq(products.slug, slug), eq(products.active, true), eq(categories.active, true)))
      .groupBy(products.id, categories.id)
      .limit(1);

    if (!row) return null;

    const variants = await db
      .select({
        id: productVariants.id,
        sku: productVariants.sku,
        size: productVariants.size,
        color: productVariants.color,
        stock: productVariants.stock,
      })
      .from(productVariants)
      .where(and(eq(productVariants.productId, row.id), eq(productVariants.active, true)))
      .orderBy(asc(productVariants.id));

    return { ...productRowToDto(row), variants };
  },

  async getRecommendationGroups(placement, contextProductId) {
    const groupConditions = [
      eq(recommendationGroups.placement, placement),
      eq(recommendationGroups.active, true),
    ];
    if (placement === "product" && contextProductId) {
      groupConditions.push(
        or(
          eq(recommendationGroups.contextProductId, contextProductId),
          sql`${recommendationGroups.contextProductId} is null`,
        )!,
      );
    }

    const groups = await db
      .select()
      .from(recommendationGroups)
      .where(and(...groupConditions))
      .orderBy(asc(recommendationGroups.sortOrder));

    return Promise.all(
      groups.map(async (group) => {
        const rows = await db
          .select({
            ...productSelection,
            tag: recommendationGroupItems.tag,
            tagColor: recommendationGroupItems.tagColor,
          })
          .from(recommendationGroupItems)
          .innerJoin(products, eq(recommendationGroupItems.productId, products.id))
          .innerJoin(categories, eq(products.categoryId, categories.id))
          .leftJoin(productVariants, eq(productVariants.productId, products.id))
          .where(
            and(
              eq(recommendationGroupItems.groupId, group.id),
              eq(products.active, true),
              eq(categories.active, true),
            ),
          )
          .groupBy(products.id, categories.id, recommendationGroupItems.groupId)
          .orderBy(asc(recommendationGroupItems.sortOrder));

        return {
          id: group.id,
          strategy: group.strategy,
          title: group.title,
          subtitle: group.subtitle,
          signal: group.signal,
          helpText: group.helpText,
          products: rows.map((row) => ({
            ...productRowToDto(row),
            tag: row.tag,
            tagColor: row.tagColor,
          })),
        };
      }),
    );
  },
};

const commerceCatalogClient = new CommerceCatalogClient(commerceCatalogRepository);

export async function getCategories(): Promise<CategoryDto[]> {
  return commerceCatalogClient.getCategories();
}

export async function getBrands(): Promise<string[]> {
  return commerceCatalogClient.getBrands();
}

export async function getCatalogProducts(filters: CatalogFilters = {}) {
  return commerceCatalogClient.getCatalogProducts(filters);
}

export async function getProductBySlug(slug: string): Promise<ProductDto | null> {
  return commerceCatalogClient.getProductBySlug(slug);
}

export async function getProductsByIds(ids: string[]): Promise<ProductDto[]> {
  if (!ids.length) return [];
  const rows = await db
    .select(productSelection)
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .leftJoin(productVariants, eq(productVariants.productId, products.id))
    .where(and(inArray(products.id, ids), eq(products.active, true), eq(categories.active, true)))
    .groupBy(products.id, categories.id);
  return rows.map(productRowToDto);
}

export async function getRecommendationGroups(
  placement: "home" | "product" | "cart" | "products",
  contextProductId?: string,
): Promise<RecommendationGroupDto[]> {
  return commerceCatalogClient.getRecommendationGroups(placement, contextProductId);
}
