import { LogOut, MapPin, Heart } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { logoutAction } from "@/app/actions/auth";
import { StoreHeader } from "@/app/components/StoreHeader";
import { getCurrentUser } from "@/lib/auth/session";
import { getAddressesByUserId } from "@/lib/store/addresses";
import { formatDeliveryWindow, getDeliveryWindow } from "@/lib/store/delivery";
import { formatPrice } from "@/lib/store/format";
import { getOrdersByUserId } from "@/lib/store/orders";

export const metadata: Metadata = { title: "Your Account" };
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const [orders, addresses] = await Promise.all([getOrdersByUserId(user.id), getAddressesByUserId(user.id)]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <StoreHeader />
      <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <p className="font-[var(--font-mono)] text-xs uppercase text-primary">Account</p>
        <h1 className="font-[var(--font-barlow)] text-4xl font-extrabold uppercase">Hi, {user.name}</h1>
        <div className="mt-6 rounded-lg border border-border bg-card p-5 sm:p-6">
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Email</dt>
              <dd className="font-medium">{user.email}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Member since</dt>
              <dd className="font-medium">{new Date(user.createdAt).toLocaleDateString()}</dd>
            </div>
          </dl>
        </div>

        <div className="mt-10 flex items-center justify-between gap-4">
          <h2 className="font-[var(--font-barlow)] text-2xl font-bold uppercase">Saved addresses</h2>
          <Link href="/account/addresses" className="flex items-center gap-1 text-sm font-medium text-primary hover:underline">
            <MapPin size={15} /> Manage ({addresses.length})
          </Link>
        </div>

        <div className="mt-6 flex items-center justify-between gap-4">
          <h2 className="font-[var(--font-barlow)] text-2xl font-bold uppercase">Wishlist</h2>
          <Link href="/wishlist" className="flex items-center gap-1 text-sm font-medium text-primary hover:underline">
            <Heart size={15} /> View saved items
          </Link>
        </div>

        <h2 className="mt-10 font-[var(--font-barlow)] text-2xl font-bold uppercase">Order history</h2>
        {orders.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">You haven&apos;t placed an order yet.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {orders.map((order) => {
              const deliveryWindow = getDeliveryWindow(new Date(order.createdAt), order.city, order.state);
              return (
                <li key={order.id}>
                  <Link
                    href={`/account/orders/${order.id}`}
                    className="flex items-center justify-between gap-4 rounded-lg border border-border bg-card p-4 hover:border-primary"
                  >
                    <div>
                      <p className="text-sm font-semibold">{order.orderNumber}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(order.createdAt).toLocaleDateString()} · <span className="capitalize">{order.status}</span>
                      </p>
                      {order.status !== "delivered" && order.status !== "cancelled" ? (
                        <p className="mt-1 text-xs font-medium text-primary">Arriving {formatDeliveryWindow(deliveryWindow)}</p>
                      ) : null}
                    </div>
                    <p className="text-sm font-semibold">{formatPrice(order.total)}</p>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        <form action={logoutAction} className="mt-10">
          <button className="flex min-h-12 w-full items-center justify-center gap-2 rounded-md border border-border font-semibold hover:bg-secondary sm:w-auto sm:px-6">
            <LogOut size={17} /> Sign out
          </button>
        </form>
      </main>
    </div>
  );
}
