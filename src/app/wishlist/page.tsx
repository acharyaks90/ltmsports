import { Heart } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { StoreHeader } from "@/app/components/StoreHeader";
import { StoreProductCard } from "@/app/components/StoreProductCard";
import { getCurrentAnonymousSession } from "@/lib/store/session";
import { getWishlist } from "@/lib/store/wishlist";

export const metadata: Metadata = { title: "Your Wishlist" };
export const dynamic = "force-dynamic";

export default async function WishlistPage() {
  const session = await getCurrentAnonymousSession();
  const products = session ? await getWishlist(session.id) : [];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <StoreHeader />
      <main className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6">
        <p className="font-[var(--font-mono)] text-xs uppercase text-primary">Saved for later</p>
        <h1 className="font-[var(--font-barlow)] text-5xl font-extrabold uppercase sm:text-6xl">Your wishlist</h1>

        {products.length === 0 ? (
          <section className="my-10 flex flex-col items-center rounded-lg border border-dashed border-border px-4 py-20 text-center">
            <Heart size={34} className="text-muted-foreground" />
            <h2 className="mt-4 font-[var(--font-barlow)] text-2xl font-bold uppercase">Nothing saved yet</h2>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">Tap the heart icon on any product to save it here for later.</p>
            <Link href="/products" className="mt-6 rounded-md bg-primary px-5 py-3 font-semibold text-primary-foreground">Browse products</Link>
          </section>
        ) : (
          <div className="my-8 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {products.map((product) => <StoreProductCard key={product.id} product={product} wishlisted />)}
          </div>
        )}
      </main>
    </div>
  );
}
