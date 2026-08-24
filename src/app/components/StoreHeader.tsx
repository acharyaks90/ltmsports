import { Heart, Menu, Search, ShoppingBag, User } from "lucide-react";
import Link from "next/link";

import { getCurrentUser } from "@/lib/auth/session";
import { getCart } from "@/lib/store/cart";
import { getCurrentAnonymousSession } from "@/lib/store/session";
import { getWishlistProductIds } from "@/lib/store/wishlist";

export async function StoreHeader() {
  const [user, session] = await Promise.all([getCurrentUser(), getCurrentAnonymousSession()]);
  const [cart, wishlistIds] = await Promise.all([
    session ? getCart(session.id) : null,
    session ? getWishlistProductIds(session.id) : new Set<string>(),
  ]);
  const itemCount = cart?.itemCount ?? 0;
  const wishlistCount = wishlistIds.size;

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary font-bold text-primary-foreground">LS</span>
          <span className="font-[var(--font-barlow)] text-xl font-bold uppercase">LTM <span className="text-sm font-medium text-muted-foreground">Sports</span></span>
        </Link>
        <nav aria-label="Primary navigation" className="hidden shrink-0 items-center gap-6 md:flex">
          <Link href="/products" className="text-sm font-medium text-muted-foreground hover:text-foreground">Shop</Link>
        </nav>

        <form action="/products" method="get" role="search" className="mx-auto hidden w-full max-w-md flex-1 sm:block">
          <label className="relative block">
            <span className="sr-only">Search sports gear, brands, products</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
            <input
              name="search"
              type="search"
              placeholder="Search sports gear, brands, products… 🔍"
              className="h-11 w-full rounded-full border border-border bg-secondary pl-10 pr-4 text-sm outline-none focus:border-primary"
            />
          </label>
        </form>

        <div className="ml-auto flex items-center gap-1">
          <Link href="/products" aria-label="Search products" className="flex h-11 w-11 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground sm:hidden">
            <Search size={19} />
          </Link>
          <Link href="/wishlist" aria-label={`Open wishlist${wishlistCount ? `, ${wishlistCount} item${wishlistCount === 1 ? "" : "s"}` : ""}`} className="relative hidden h-11 w-11 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground sm:flex">
            <Heart size={19} />
            {wishlistCount ? (
              <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 font-[var(--font-mono)] text-[10px] font-bold leading-none text-primary-foreground">
                {wishlistCount > 99 ? "99+" : wishlistCount}
              </span>
            ) : null}
          </Link>
          <Link href="/cart" aria-label={`Open cart${itemCount ? `, ${itemCount} item${itemCount === 1 ? "" : "s"}` : ""}`} className="relative flex h-11 w-11 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground">
            <ShoppingBag size={19} />
            {itemCount ? (
              <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 font-[var(--font-mono)] text-[10px] font-bold leading-none text-primary-foreground">
                {itemCount > 99 ? "99+" : itemCount}
              </span>
            ) : null}
          </Link>
          {user ? (
            <Link href="/account" aria-label="Your account" className="flex h-11 items-center gap-2 rounded-md px-2 text-muted-foreground hover:bg-secondary hover:text-foreground">
              <User size={19} /> <span className="hidden text-sm font-medium sm:inline">{user.name.split(" ")[0]}</span>
            </Link>
          ) : (
            <Link href="/login" className="ml-1 hidden h-11 items-center rounded-md px-3 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground sm:flex">
              Sign in
            </Link>
          )}
          <Link href="/products" aria-label="Open navigation" className="flex h-11 w-11 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground md:hidden">
            <Menu size={20} />
          </Link>
        </div>
      </div>
    </header>
  );
}
