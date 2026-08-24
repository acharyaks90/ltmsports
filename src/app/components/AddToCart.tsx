"use client";

import { ArrowRight, Minus, Plus, ShoppingBag, Zap } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { addToCartAction } from "@/app/actions/cart";
import type { VariantDto } from "@/lib/store/types";

export function AddToCart({ variants }: { variants: VariantDto[] }) {
  const router = useRouter();
  const available = variants.filter((variant) => variant.stock > 0);
  const [variantId, setVariantId] = useState(available[0]?.id ?? "");
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState("");
  const [added, setAdded] = useState(false);
  const [pending, startTransition] = useTransition();
  const selected = variants.find((variant) => variant.id === variantId);

  const add = () => {
    startTransition(async () => {
      const result = await addToCartAction({ productVariantId: variantId, quantity });
      setMessage(result.message);
      setAdded(result.ok);
    });
  };

  const buyNow = () => {
    startTransition(async () => {
      const result = await addToCartAction({ productVariantId: variantId, quantity });
      if (result.ok) {
        router.push("/checkout");
        return;
      }
      setMessage(result.message);
      setAdded(false);
    });
  };

  return (
    <div className="space-y-5">
      <fieldset>
        <legend className="mb-2 font-[var(--font-mono)] text-xs uppercase text-muted-foreground">Choose size</legend>
        <div className="flex flex-wrap gap-2">
          {variants.map((variant) => (
            <button
              key={variant.id}
              type="button"
              disabled={variant.stock === 0}
              aria-pressed={variantId === variant.id}
              onClick={() => setVariantId(variant.id)}
              className="min-h-11 rounded-md border px-4 text-sm disabled:cursor-not-allowed disabled:opacity-40"
              style={{
                borderColor: variantId === variant.id ? "var(--primary)" : "var(--border)",
                background: variantId === variant.id ? "var(--primary)" : "var(--secondary)",
                color: variantId === variant.id ? "var(--primary-foreground)" : "var(--foreground)",
              }}
            >
              {variant.size}{variant.color !== "Default" ? ` · ${variant.color}` : ""}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="flex h-12 items-center rounded-md border border-border bg-secondary">
          <button type="button" aria-label="Decrease quantity" onClick={() => setQuantity((value) => Math.max(1, value - 1))} className="flex h-11 w-11 items-center justify-center"><Minus size={16} /></button>
          <output aria-label="Quantity" className="w-10 text-center font-[var(--font-mono)]">{quantity}</output>
          <button type="button" aria-label="Increase quantity" onClick={() => setQuantity((value) => Math.min(Math.min(selected?.stock ?? 1, 20), value + 1))} className="flex h-11 w-11 items-center justify-center"><Plus size={16} /></button>
        </div>
        <button type="button" disabled={!selected || pending} onClick={add} className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-md bg-primary px-5 font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50">
          <ShoppingBag size={18} /> {pending ? "Adding…" : "Add to cart"}
        </button>
      </div>
      <button type="button" disabled={!selected || pending} onClick={buyNow} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-md border-2 border-primary px-5 font-semibold text-primary disabled:cursor-not-allowed disabled:opacity-50">
        <Zap size={18} /> {pending ? "Processing…" : "Buy now"}
      </button>
      {added ? (
        <Link href="/cart" className="flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-secondary px-5 font-semibold hover:bg-secondary/70">
          Go to cart <ArrowRight size={16} />
        </Link>
      ) : null}
      <p aria-live="polite" className="min-h-5 text-sm text-muted-foreground">{message}</p>
    </div>
  );
}
