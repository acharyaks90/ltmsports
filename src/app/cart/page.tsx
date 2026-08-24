import { ArrowRight, ShoppingBag } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { CartItemControls } from "@/app/components/CartItemControls";
import { CouponForm } from "@/app/components/CouponForm";
import { StoreHeader } from "@/app/components/StoreHeader";
import { StoreRecommendationGroup } from "@/app/components/StoreRecommendationGroup";
import { getCart } from "@/lib/store/cart";
import { getRecommendationGroups } from "@/lib/store/catalog";
import { formatPrice } from "@/lib/store/format";
import { getCurrentAnonymousSession } from "@/lib/store/session";
import { getWishlistProductIds } from "@/lib/store/wishlist";

export const metadata: Metadata = { title: "Your Cart" };
export const dynamic = "force-dynamic";

export default async function CartPage() {
  const session = await getCurrentAnonymousSession();
  const [cart, groups, wishlistedIds] = await Promise.all([
    session ? getCart(session.id) : null,
    getRecommendationGroups("cart"),
    session ? getWishlistProductIds(session.id) : new Set<string>(),
  ]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <StoreHeader />
      <main className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6">
        <p className="font-[var(--font-mono)] text-xs uppercase text-primary">Your cart</p>
        <h1 className="font-[var(--font-barlow)] text-5xl font-extrabold uppercase sm:text-6xl">Your cart</h1>

        {!cart?.items.length ? (
          <section className="my-10 flex flex-col items-center rounded-lg border border-dashed border-border px-4 py-20 text-center">
            <ShoppingBag size={34} className="text-muted-foreground" />
            <h2 className="mt-4 font-[var(--font-barlow)] text-2xl font-bold uppercase">Your cart is empty</h2>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">Browse the catalog and add a product to start your cart.</p>
            <Link href="/products" className="mt-6 rounded-md bg-primary px-5 py-3 font-semibold text-primary-foreground">Browse products</Link>
          </section>
        ) : (
          <div className="my-8 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
            <section aria-label="Cart items" className="space-y-3">
              {cart.items.map((item) => (
                <article key={item.id} className="grid gap-4 rounded-lg border border-border bg-card p-4 sm:grid-cols-[112px_minmax(0,1fr)]">
                  <Link href={`/products/${item.product.slug}`} className="relative aspect-square overflow-hidden rounded-md bg-secondary">
                    <Image src={item.product.imageUrl} alt={item.product.name} fill sizes="112px" className="object-cover" />
                  </Link>
                  <div className="min-w-0">
                    <div className="flex flex-col justify-between gap-2 sm:flex-row">
                      <div>
                        <p className="font-[var(--font-mono)] text-[10px] uppercase text-muted-foreground">{item.product.brand}</p>
                        <h2 className="font-semibold"><Link href={`/products/${item.product.slug}`} className="hover:text-primary">{item.product.name}</Link></h2>
                        <p className="mt-1 text-xs text-muted-foreground">{item.variant.size}{item.variant.color !== "Default" ? ` · ${item.variant.color}` : ""} · {item.variant.sku}</p>
                      </div>
                      <p className="font-[var(--font-barlow)] text-xl font-bold">{formatPrice(item.unitPrice * item.quantity)}</p>
                    </div>
                    <div className="mt-5"><CartItemControls itemId={item.id} quantity={item.quantity} stock={item.variant.stock} /></div>
                  </div>
                </article>
              ))}
            </section>
            <aside className="rounded-lg border border-border bg-card p-5 lg:sticky lg:top-24">
              <h2 className="font-[var(--font-barlow)] text-2xl font-bold uppercase">Order summary</h2>
              <div className="mt-4">
                <CouponForm couponCode={cart.couponCode} />
              </div>
              <dl className="mt-5 space-y-3 text-sm">
                <div className="flex justify-between"><dt className="text-muted-foreground">Items ({cart.itemCount})</dt><dd>{formatPrice(cart.subtotal)}</dd></div>
                {cart.discount > 0 && (
                  <div className="flex justify-between"><dt className="text-muted-foreground">Discount</dt><dd className="text-primary">-{formatPrice(cart.discount)}</dd></div>
                )}
                <div className="flex justify-between"><dt className="text-muted-foreground">Delivery</dt><dd className="text-primary">Free</dd></div>
                <div className="flex justify-between border-t border-border pt-3 text-base font-semibold"><dt>Total</dt><dd className="font-[var(--font-barlow)] text-2xl">{formatPrice(cart.total)}</dd></div>
              </dl>
              <Link href="/checkout" className="mt-5 flex min-h-12 items-center justify-center gap-2 rounded-md bg-primary px-4 font-semibold text-primary-foreground">Checkout <ArrowRight size={16} /></Link>
              <p className="mt-3 text-center text-xs text-muted-foreground">Sign in required at checkout so your orders are saved to your account.</p>
            </aside>
          </div>
        )}

        <div className="mt-14 flex flex-col gap-14">
          {groups.map((group) => <StoreRecommendationGroup key={group.id} group={group} wishlistedIds={wishlistedIds} />)}
        </div>
      </main>
    </div>
  );
}
