import { CheckCircle2 } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { StoreHeader } from "@/app/components/StoreHeader";
import { formatDeliveryWindow, getDeliveryWindow } from "@/lib/store/delivery";
import { formatPrice } from "@/lib/store/format";
import { getOrderByPublicToken } from "@/lib/store/orders";

export const metadata: Metadata = { title: "Order Confirmed" };
export const dynamic = "force-dynamic";

export default async function OrderPage({ params }: { params: Promise<{ token: string }> }) {
  const order = await getOrderByPublicToken((await params).token);
  if (!order) notFound();
  const deliveryWindow = getDeliveryWindow(new Date(order.createdAt), order.city, order.state);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <StoreHeader />
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="rounded-lg border border-border bg-card p-5 sm:p-8">
          <CheckCircle2 size={42} className="text-primary" />
          <p className="mt-5 font-[var(--font-mono)] text-xs uppercase text-primary">Order {order.orderNumber}</p>
          <h1 className="font-[var(--font-barlow)] text-4xl font-extrabold uppercase sm:text-5xl">Order confirmed</h1>
          <p className="mt-3 text-muted-foreground">Thanks, {order.guestName}. Your order is confirmed. Keep this private page URL to reference the order, or find it anytime in your <Link href="/account" className="font-medium text-primary hover:underline">account order history</Link>.</p>
          {order.paymentStatus === "paid" && (
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              Paid via Razorpay · {order.razorpayPaymentId}
            </p>
          )}
          <div className="my-7 border-y border-border py-5">
            <h2 className="font-[var(--font-barlow)] text-xl font-bold uppercase">Items</h2>
            <ul className="mt-4 space-y-4">
              {order.items.map((item) => (
                <li key={item.id} className="grid grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-3">
                  <div className="relative h-16 w-16 overflow-hidden rounded bg-secondary"><Image src={item.imageUrl} alt="" fill sizes="64px" className="object-cover" /></div>
                  <div><p className="text-sm font-semibold">{item.productName}</p><p className="text-xs text-muted-foreground">{item.quantity} × {item.size}{item.color !== "Default" ? ` · ${item.color}` : ""}</p></div>
                  <p className="text-sm font-semibold">{formatPrice(item.lineTotal)}</p>
                </li>
              ))}
            </ul>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div><h2 className="font-[var(--font-barlow)] text-lg font-bold uppercase">Delivery to</h2><address className="mt-2 text-sm not-italic leading-relaxed text-muted-foreground">{order.addressLine1}<br />{order.addressLine2 ? <>{order.addressLine2}<br /></> : null}{order.city}, {order.state} {order.postalCode}</address><p className="mt-2 text-xs text-muted-foreground">Shipped from our Hinjewadi, Pune warehouse.</p></div>
            <dl className="space-y-2 text-sm"><div className="flex justify-between"><dt className="text-muted-foreground">Status</dt><dd className="capitalize text-primary">{order.status}</dd></div><div className="flex justify-between"><dt className="text-muted-foreground">Delivery</dt><dd>Free</dd></div><div className="flex justify-between"><dt className="text-muted-foreground">Arriving</dt><dd className="font-medium text-primary">{formatDeliveryWindow(deliveryWindow)}</dd></div><div className="flex justify-between border-t border-border pt-2 text-base font-semibold"><dt>Total</dt><dd>{formatPrice(order.total)}</dd></div></dl>
          </div>
          <Link href="/products" className="mt-8 inline-flex rounded-md bg-primary px-5 py-3 font-semibold text-primary-foreground">Continue shopping</Link>
        </div>
      </main>
    </div>
  );
}
