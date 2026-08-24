"use client";

import { Tag, X } from "lucide-react";
import { useState, useTransition } from "react";

import { applyCouponAction, removeCouponAction } from "@/app/actions/cart";

export function CouponForm({ couponCode }: { couponCode: string | null }) {
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  const apply = () => {
    startTransition(async () => {
      const result = await applyCouponAction({ code });
      setMessage(result.message);
      if (result.ok) setCode("");
    });
  };

  const remove = () => {
    startTransition(async () => {
      const result = await removeCouponAction();
      setMessage(result.message);
    });
  };

  if (couponCode) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-md border border-primary/40 bg-primary/10 px-3 py-2 text-sm">
        <span className="flex items-center gap-2 font-semibold text-primary">
          <Tag size={14} /> {couponCode} applied
        </span>
        <button type="button" disabled={pending} onClick={remove} aria-label="Remove coupon" className="text-muted-foreground hover:text-destructive disabled:opacity-40">
          <X size={16} />
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="flex gap-2">
        <label className="sr-only" htmlFor="coupon-code">Coupon code</label>
        <input
          id="coupon-code"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          placeholder="Coupon code"
          className="h-10 min-w-0 flex-1 rounded-md border border-border bg-secondary px-3 text-sm uppercase outline-none focus:border-primary"
        />
        <button type="button" disabled={pending || !code.trim()} onClick={apply} className="h-10 shrink-0 rounded-md border border-border px-4 text-sm font-semibold hover:bg-secondary disabled:opacity-40">
          {pending ? "Applying…" : "Apply"}
        </button>
      </div>
      {message ? <p aria-live="polite" className="mt-2 text-xs text-muted-foreground">{message}</p> : null}
    </div>
  );
}
