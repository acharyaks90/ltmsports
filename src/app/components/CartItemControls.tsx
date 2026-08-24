"use client";

import { Minus, Plus, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import { removeCartItemAction, updateCartItemAction } from "@/app/actions/cart";

export function CartItemControls({ itemId, quantity, stock }: { itemId: string; quantity: number; stock: number }) {
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  const update = (nextQuantity: number) => {
    startTransition(async () => {
      const result = await updateCartItemAction({ itemId, quantity: nextQuantity });
      setMessage(result.message);
    });
  };

  const remove = () => {
    startTransition(async () => {
      const result = await removeCartItemAction({ itemId });
      setMessage(result.message);
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex h-10 items-center rounded-md border border-border bg-secondary">
        <button type="button" disabled={pending || quantity <= 1} aria-label="Decrease quantity" onClick={() => update(quantity - 1)} className="flex h-10 w-10 items-center justify-center disabled:opacity-40"><Minus size={14} /></button>
        <output aria-label="Quantity" className="w-8 text-center font-[var(--font-mono)] text-sm">{quantity}</output>
        <button type="button" disabled={pending || quantity >= Math.min(stock, 20)} aria-label="Increase quantity" onClick={() => update(quantity + 1)} className="flex h-10 w-10 items-center justify-center disabled:opacity-40"><Plus size={14} /></button>
      </div>
      <button type="button" disabled={pending} onClick={remove} className="flex h-10 items-center gap-2 rounded-md px-3 text-sm text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-40"><Trash2 size={15} /> Remove</button>
      <span aria-live="polite" className="text-xs text-muted-foreground">{pending ? "Updating…" : message}</span>
    </div>
  );
}
