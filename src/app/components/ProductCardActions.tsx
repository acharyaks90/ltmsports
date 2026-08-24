"use client";

import { ChevronRight, Minus, Plus, ShoppingBag, Zap } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { quickAddToCartAction } from "@/app/actions/cart";

const MAX_QUANTITY_PER_ITEM = 20;

interface ProductCardActionsProps {
  productId: string;
  stock: number;
  slug?: string;
  showQuantity?: boolean;
  showBuyNow?: boolean;
  showViewDetails?: boolean;
}

export function ProductCardActions({
  productId,
  stock,
  slug,
  showQuantity = false,
  showBuyNow = false,
  showViewDetails = true,
}: ProductCardActionsProps) {
  const router = useRouter();
  const maxQuantity = Math.min(stock, MAX_QUANTITY_PER_ITEM);
  const inStock = maxQuantity > 0;
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  const addToCart = () => {
    startTransition(async () => {
      const result = await quickAddToCartAction({ productId, quantity });
      setMessage(result.message);
      setTimeout(() => setMessage(""), 3000);
    });
  };

  const buyNow = () => {
    startTransition(async () => {
      const result = await quickAddToCartAction({ productId, quantity });
      if (result.ok) {
        router.push("/checkout");
        return;
      }
      setMessage(result.message);
    });
  };

  return (
    <div className="mt-1 space-y-1.5">
      {showQuantity && inStock && (
        <div className="flex h-9 items-center rounded-md border border-border bg-secondary">
          <button
            type="button"
            disabled={pending || quantity <= 1}
            aria-label="Decrease quantity"
            onClick={() => setQuantity((value) => Math.max(1, value - 1))}
            className="flex h-9 w-9 items-center justify-center disabled:opacity-40"
          >
            <Minus size={13} />
          </button>
          <output aria-label="Quantity" className="flex-1 text-center font-[var(--font-mono)] text-xs">
            {quantity}
          </output>
          <button
            type="button"
            disabled={pending || quantity >= maxQuantity}
            aria-label="Increase quantity"
            onClick={() => setQuantity((value) => Math.min(maxQuantity, value + 1))}
            className="flex h-9 w-9 items-center justify-center disabled:opacity-40"
          >
            <Plus size={13} />
          </button>
        </div>
      )}

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={!inStock || pending}
          onClick={addToCart}
          className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-md bg-primary px-2 text-xs font-bold text-primary-foreground transition-colors hover:bg-[#22f08a] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ShoppingBag size={13} />
          <span>{pending ? "Adding…" : "Add to cart"}</span>
        </button>

        {showBuyNow ? (
          <button
            type="button"
            disabled={!inStock || pending}
            onClick={buyNow}
            className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-md border border-primary bg-primary/10 px-2 text-xs font-bold text-primary transition-colors hover:bg-primary/20 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Zap size={13} />
            <span>Buy now</span>
          </button>
        ) : null}

        {showViewDetails && slug ? (
          <Link
            href={`/products/${slug}`}
            className="flex h-9 flex-1 items-center justify-center gap-1 rounded-md border border-border bg-secondary px-2 text-xs font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
          >
            <span>View details</span>
            <ChevronRight size={13} />
          </Link>
        ) : null}
      </div>

      {message ? <p aria-live="polite" className="text-center text-[11px] font-medium text-primary">{message}</p> : null}
    </div>
  );
}
