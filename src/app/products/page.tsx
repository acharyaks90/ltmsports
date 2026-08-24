import { Filter, SlidersHorizontal } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { StoreHeader } from "@/app/components/StoreHeader";
import { StoreProductCard } from "@/app/components/StoreProductCard";
import { StoreRecommendationGroup } from "@/app/components/StoreRecommendationGroup";
import { getBrands, getCatalogProducts, getCategories, getRecommendationGroups } from "@/lib/store/catalog";
import { getCurrentAnonymousSession } from "@/lib/store/session";
import type { CatalogFilters } from "@/lib/store/types";
import { getWishlistProductIds } from "@/lib/store/wishlist";

export const metadata: Metadata = {
  title: "Shop Sports Gear",
  description: "Browse sports footwear, training equipment, recovery gear, and accessories.",
};

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

const single = (value: string | string[] | undefined) =>
  typeof value === "string" ? value : undefined;

const positiveNumber = (value: string | undefined) => {
  if (!value) return undefined;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : undefined;
};

function pageHref(params: SearchParams, page: number) {
  const next = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string" && value && key !== "page") next.set(key, value);
  }
  next.set("page", String(page));
  return `/products?${next.toString()}`;
}

export default async function ProductsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const sortValue = single(params.sort);
  const allowedSorts = new Set<CatalogFilters["sort"]>(["featured", "price-asc", "price-desc", "rating", "name"]);
  const sort = allowedSorts.has(sortValue as CatalogFilters["sort"])
    ? (sortValue as CatalogFilters["sort"])
    : "featured";
  const minRupees = positiveNumber(single(params.minPrice));
  const maxRupees = positiveNumber(single(params.maxPrice));
  const filters: CatalogFilters = {
    search: single(params.search),
    category: single(params.category),
    brand: single(params.brand),
    minPrice: minRupees === undefined ? undefined : Math.round(minRupees * 100),
    maxPrice: maxRupees === undefined ? undefined : Math.round(maxRupees * 100),
    inStock: single(params.inStock) === "true",
    sort,
    page: Math.max(positiveNumber(single(params.page)) ?? 1, 1),
  };

  const [catalog, categories, brands, session] = await Promise.all([
    getCatalogProducts(filters),
    getCategories(),
    getBrands(),
    getCurrentAnonymousSession(),
  ]);
  const groups = await getRecommendationGroups("products");
  const wishlistedIds = session ? await getWishlistProductIds(session.id) : new Set<string>();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <StoreHeader />
      <main className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6">
        <div className="mb-8 max-w-2xl">
          <p className="font-[var(--font-mono)] text-xs uppercase text-primary">The full lineup</p>
          <h1 className="font-[var(--font-barlow)] text-5xl font-extrabold uppercase sm:text-6xl">Shop sports gear</h1>
          <p className="mt-2 text-muted-foreground">
            {filters.search ? (
              <>Showing search results for <span className="font-semibold text-primary">&quot;{filters.search}&quot;</span> ({catalog.total} products)</>
            ) : (
              <>Search and compare {catalog.total} products across training, competition, and recovery.</>
            )}
          </p>
        </div>

        <form action="/products" method="get" className="mb-8 grid gap-3 rounded-lg border border-border bg-card p-4 md:grid-cols-12">
          {filters.search ? <input type="hidden" name="search" value={filters.search} /> : null}
          <label className="md:col-span-3">
            <span className="sr-only">Category</span>
            <select name="category" defaultValue={filters.category ?? ""} className="h-11 w-full rounded-md border border-border bg-secondary px-3 text-sm outline-none focus:border-primary">
              <option value="">All categories</option>
              {categories.map((category) => <option key={category.id} value={category.slug}>{category.name}</option>)}
            </select>
          </label>
          <label className="md:col-span-3">
            <span className="sr-only">Brand</span>
            <select name="brand" defaultValue={filters.brand ?? ""} className="h-11 w-full rounded-md border border-border bg-secondary px-3 text-sm outline-none focus:border-primary">
              <option value="">All brands</option>
              {brands.map((brand) => <option key={brand} value={brand}>{brand}</option>)}
            </select>
          </label>
          <label className="md:col-span-3">
            <span className="sr-only">Sort products</span>
            <select name="sort" defaultValue={sort} className="h-11 w-full rounded-md border border-border bg-secondary px-3 text-sm outline-none focus:border-primary">
              <option value="featured">Featured</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="rating">Top rated</option>
              <option value="name">Name</option>
            </select>
          </label>
          <button type="submit" className="flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground md:col-span-3"><SlidersHorizontal size={16} /> Apply filters</button>
          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-3 md:col-span-12">
            <Filter size={15} className="text-muted-foreground" />
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="inStock" value="true" defaultChecked={filters.inStock} className="h-4 w-4 accent-primary" /> In stock only</label>
            <label className="flex items-center gap-2 text-sm">Min ₹<input type="number" min="0" name="minPrice" defaultValue={minRupees} className="h-9 w-24 rounded border border-border bg-secondary px-2" /></label>
            <label className="flex items-center gap-2 text-sm">Max ₹<input type="number" min="0" name="maxPrice" defaultValue={maxRupees} className="h-9 w-24 rounded border border-border bg-secondary px-2" /></label>
            <Link href="/products" className="ml-auto text-sm text-muted-foreground hover:text-primary">Clear filters</Link>
          </div>
        </form>

        {catalog.products.length ? (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4">
            {catalog.products.map((product) => <StoreProductCard key={product.id} product={product} wishlisted={wishlistedIds.has(product.id)} />)}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-border py-20 text-center">
            <h2 className="font-[var(--font-barlow)] text-2xl font-bold uppercase">No gear found</h2>
            <p className="mt-1 text-sm text-muted-foreground">Try removing a filter or using a broader search.</p>
            <Link href="/products" className="mt-5 inline-block rounded-md bg-primary px-4 py-2 font-semibold text-primary-foreground">Reset catalog</Link>
          </div>
        )}

        {catalog.totalPages > 1 ? (
          <nav aria-label="Catalog pages" className="mt-10 flex items-center justify-center gap-3">
            {catalog.page > 1 ? <Link href={pageHref(params, catalog.page - 1)} className="rounded-md border border-border px-4 py-2 text-sm hover:border-primary">Previous</Link> : null}
            <span className="font-[var(--font-mono)] text-xs text-muted-foreground">Page {catalog.page} of {catalog.totalPages}</span>
            {catalog.page < catalog.totalPages ? <Link href={pageHref(params, catalog.page + 1)} className="rounded-md border border-border px-4 py-2 text-sm hover:border-primary">Next</Link> : null}
          </nav>
        ) : null}

        <div className="mt-14 flex flex-col gap-14">
          {groups.map((group) => <StoreRecommendationGroup key={group.id} group={group} wishlistedIds={wishlistedIds} />)}
        </div>
      </main>
    </div>
  );
}
