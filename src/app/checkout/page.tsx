import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { CheckoutForm } from "@/app/components/CheckoutForm";
import { StoreHeader } from "@/app/components/StoreHeader";
import { getCurrentUser } from "@/lib/auth/session";
import { getCart } from "@/lib/store/cart";
import { formatPrice } from "@/lib/store/format";
import { getCurrentAnonymousSession } from "@/lib/store/session";
import { getAddressesByUserId } from "@/lib/store/addresses";

export const metadata: Metadata = { title: "Checkout" };
export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?redirect=/checkout");

  const session = await getCurrentAnonymousSession();
  const cart = session ? await getCart(session.id) : null;
  if (!cart?.items.length) redirect("/cart");

  const addresses = await getAddressesByUserId(user.id);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <StoreHeader />
      <main className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6">
        <p className="font-[var(--font-mono)] text-xs uppercase text-primary">Almost there</p>
        <h1 className="font-[var(--font-barlow)] text-5xl font-extrabold uppercase sm:text-6xl">Checkout</h1>
        <div className="mt-8 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <CheckoutForm addresses={addresses} user={{ name: user.name, email: user.email }} />
          <aside className="rounded-lg border border-border bg-card p-5 lg:sticky lg:top-24">
            <h2 className="font-[var(--font-barlow)] text-2xl font-bold uppercase">Order summary</h2>
            <ul className="mt-4 space-y-3 text-sm">
              {cart.items.map((item) => <li key={item.id} className="flex justify-between gap-3"><span className="text-muted-foreground">{item.quantity} × {item.product.name}</span><span className="shrink-0">{formatPrice(item.unitPrice * item.quantity)}</span></li>)}
            </ul>
            <dl className="mt-5 border-t border-border pt-4">
              <div className="flex justify-between"><dt>Total</dt><dd className="font-[var(--font-barlow)] text-2xl font-bold">{formatPrice(cart.subtotal)}</dd></div>
              <div className="mt-1 flex justify-between text-xs"><dt className="text-muted-foreground">Delivery</dt><dd className="text-primary">Free</dd></div>
            </dl>
            <p className="mt-4 text-xs text-muted-foreground">Ships from our Hinjewadi, Pune warehouse — arrives in 1-2 days within Pune, 2-3 days elsewhere in Maharashtra, or 4-6 days for other states.</p>
          </aside>
        </div>
      </main>
    </div>
  );
}
