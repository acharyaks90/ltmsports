import { ChevronRight, Star } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CompareButton } from "@/app/components/CompareButton";
import { AddToCart } from "@/app/components/AddToCart";
import { ProductImage } from "@/app/components/ProductImage";
import { SaleBanner } from "@/app/components/SaleBanner";
import { StoreHeader } from "@/app/components/StoreHeader";
import { StoreRecommendationGroup } from "@/app/components/StoreRecommendationGroup";
import { WishlistButton } from "@/app/components/WishlistButton";
import { formatPrice } from "@/lib/store/format";
import { getProductBySlug, getRecommendationGroups } from "@/lib/store/catalog";
import { getActiveCoupons } from "@/lib/store/coupons";
import { getCurrentAnonymousSession } from "@/lib/store/session";
import type { RecommendationGroupDto } from "@/lib/store/types";
import { getWishlistProductIds } from "@/lib/store/wishlist";

export const dynamic = "force-dynamic";

type ProductPageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const product = await getProductBySlug((await params).slug);
  return product ? { title: product.name, description: product.description } : { title: "Product not found" };
}

// Several placements reuse the same curated product lineups; keep only the first group with a given lineup.
function dedupeByProducts(groups: RecommendationGroupDto[]) {
  const seen = new Set<string>();
  return groups.filter((group) => {
    const key = group.products.map((product) => product.id).sort().join(",");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export default async function ProductPage({ params }: ProductPageProps) {
  const product = await getProductBySlug((await params).slug);
  if (!product) notFound();

  const [productGroups, homeGroups, cartGroups, catalogGroups, coupons, session] = await Promise.all([
    getRecommendationGroups("product", product.id),
    getRecommendationGroups("home"),
    getRecommendationGroups("cart"),
    getRecommendationGroups("products"),
    getActiveCoupons(),
    getCurrentAnonymousSession(),
  ]);
  const groups = dedupeByProducts([...productGroups, ...homeGroups, ...cartGroups, ...catalogGroups]);
  const wishlistedIds = session ? await getWishlistProductIds(session.id) : new Set<string>();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <StoreHeader />
      <main className="mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-6">
        <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1 text-xs text-muted-foreground">
          <Link href="/products">Shop</Link><ChevronRight size={12} /><Link href={`/products?category=${product.category.slug}`}>{product.category.name}</Link><ChevronRight size={12} /><span className="truncate text-foreground">{product.name}</span>
        </nav>
        <section className="grid overflow-hidden rounded-lg border border-border bg-card lg:grid-cols-2">
          <div className="relative min-h-[360px] bg-secondary sm:min-h-[520px]">
            <ProductImage src={product.imageUrl} alt={product.name} fill priority sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
          </div>
          <div className="flex flex-col justify-center p-5 sm:p-8 lg:p-10">
            <p className="font-[var(--font-mono)] text-xs uppercase text-primary">{product.brand} · {product.category.name}</p>
            <div className="mt-2 flex items-start justify-between gap-3">
              <h1 className="font-[var(--font-barlow)] text-4xl font-extrabold uppercase leading-none sm:text-5xl">{product.name}</h1>
              <div className="flex items-center gap-2">
                <CompareButton product={product} variant="button" />
                <WishlistButton
                  productId={product.id}
                  initialWishlisted={wishlistedIds.has(product.id)}
                  size={19}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-border text-muted-foreground hover:border-primary hover:text-primary"
                />
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground"><Star size={15} fill="#f59e0b" stroke="#f59e0b" /><span>{product.rating.toFixed(1)} ({product.reviewCount.toLocaleString("en-IN")} reviews)</span></div>
            <div className="mt-6 flex items-baseline gap-3">
              <span className="font-[var(--font-barlow)] text-4xl font-bold">{formatPrice(product.price)}</span>
              {product.originalPrice ? <span className="text-base text-muted-foreground line-through">{formatPrice(product.originalPrice)}</span> : null}
            </div>
            <p className={`mt-2 text-sm font-semibold ${product.stock > 0 ? "text-primary" : "text-destructive"}`}>{product.stock > 0 ? "In stock" : "Out of stock"}</p>
            <p className="my-6 leading-relaxed text-muted-foreground">{product.description}</p>
            <AddToCart variants={product.variants ?? []} />
          </div>
        </section>
        <div className="mt-10">
          <SaleBanner coupons={coupons} />
        </div>
        <div className="mt-10 flex flex-col gap-14">
          {groups.map((group) => <StoreRecommendationGroup key={group.id} group={group} wishlistedIds={wishlistedIds} />)}
        </div>
      </main>
    </div>
  );
}
