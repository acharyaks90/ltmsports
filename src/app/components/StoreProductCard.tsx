import { ArrowUpRight, Star } from "lucide-react";
import Link from "next/link";

import { CompareButton } from "@/app/components/CompareButton";
import { ProductImage } from "@/app/components/ProductImage";
import { ProductCardActions } from "@/app/components/ProductCardActions";
import { WishlistButton } from "@/app/components/WishlistButton";
import { formatPrice } from "@/lib/store/format";
import type { ProductDto } from "@/lib/store/types";

export function StoreProductCard({ product, wishlisted = false }: { product: ProductDto; wishlisted?: boolean }) {
  const discount = product.originalPrice
    ? Math.round((1 - product.price / product.originalPrice) * 100)
    : 0;

  return (
    <article className="group flex min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-card transition-transform duration-300 hover:-translate-y-1">
      <div className="relative aspect-square overflow-hidden bg-secondary">
        <Link href={`/products/${product.slug}`} className="absolute inset-0 focus-visible:outline-2 focus-visible:outline-primary">
          <ProductImage
            src={product.imageUrl}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <span className="absolute inset-0 bg-gradient-to-t from-black/35 to-transparent" />
          {product.tag ? (
            <span className="absolute left-2 top-2 rounded px-2 py-1 font-[var(--font-mono)] text-[10px] font-semibold uppercase text-white" style={{ backgroundColor: product.tagColor ?? "var(--primary)" }}>
              {product.tag}
            </span>
          ) : null}
          {discount > 0 ? <span className="absolute right-2 top-12 rounded bg-destructive px-2 py-1 font-[var(--font-mono)] text-[10px] font-semibold text-white">-{discount}%</span> : null}
        </Link>
        <div className="absolute left-2 bottom-2 z-10">
          <CompareButton product={product} variant="badge" />
        </div>
        <WishlistButton productId={product.id} initialWishlisted={wishlisted} className="absolute right-2 top-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur hover:bg-black/60 disabled:opacity-60" />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
        <span className="font-[var(--font-mono)] text-[10px] uppercase text-muted-foreground">{product.brand} · {product.category.name}</span>
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug sm:text-base">
          <Link href={`/products/${product.slug}`} className="hover:text-primary focus-visible:outline-2 focus-visible:outline-primary">{product.name}</Link>
        </h3>
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <Star size={12} fill="#f59e0b" stroke="#f59e0b" aria-hidden="true" />
          <span>{product.rating.toFixed(1)} ({product.reviewCount.toLocaleString("en-IN")})</span>
        </div>
        <div className="mt-auto pt-2">
          <div className="flex items-baseline gap-2">
            <p className="font-[var(--font-barlow)] text-xl font-bold">{formatPrice(product.price)}</p>
            {product.originalPrice ? (
              <>
                <p className="text-xs text-muted-foreground line-through">{formatPrice(product.originalPrice)}</p>
                <span className="font-[var(--font-mono)] text-[10px] font-bold text-destructive">-{discount}%</span>
              </>
            ) : null}
          </div>
          <p className={`mt-1 text-xs font-semibold ${product.stock > 0 ? "text-primary" : "text-destructive"}`}>
            {product.stock > 0 ? "✓ In stock" : "Out of stock"}
          </p>
        </div>
        <ProductCardActions productId={product.id} stock={product.stock} slug={product.slug} />
      </div>
    </article>
  );
}
