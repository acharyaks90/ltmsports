import { Sparkles } from "lucide-react";

import { CopyCodeButton } from "@/app/components/CopyCodeButton";
import type { Coupon } from "@/lib/store/coupons";
import { formatPrice } from "@/lib/store/format";

function splitTitle(description: string) {
  const [title, ...rest] = description.split("—");
  return rest.length ? { title: title.trim(), subtitle: rest.join("—").trim() } : { title: "Special offer", subtitle: description };
}

function discountLabel(coupon: Coupon) {
  return coupon.discountType === "percent"
    ? `${coupon.discountValue}% OFF`
    : `${formatPrice(coupon.discountValue)} OFF`;
}

export function SaleBanner({ coupons }: { coupons: Coupon[] }) {
  if (!coupons.length) return null;

  // Side by side like before, but only the first coupon gets the bold primary treatment —
  // the rest use the muted secondary palette so they read as supporting offers, not competitors.
  const [primary, ...secondary] = coupons;

  return (
    <section aria-labelledby="sale-banner-title" className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
      <p id="sale-banner-title" className="mb-3 flex items-center gap-2 font-[var(--font-mono)] text-xs font-semibold uppercase text-primary">
        <Sparkles size={14} /> Limited-time offers
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {(() => {
          const { title, subtitle } = splitTitle(primary.description);
          return (
            <div className="flex items-center justify-between gap-4 rounded-lg bg-primary px-5 py-4 text-primary-foreground">
              <div className="min-w-0">
                <p className="font-[var(--font-barlow)] text-xl font-extrabold uppercase leading-tight">{title}</p>
                <p className="mt-0.5 truncate text-sm text-primary-foreground/80">{subtitle}</p>
                <p className="mt-1 font-[var(--font-mono)] text-xs font-semibold uppercase">{discountLabel(primary)}</p>
              </div>
              <CopyCodeButton code={primary.code} tone="primary" />
            </div>
          );
        })()}
        {secondary.map((coupon) => {
          const { title, subtitle } = splitTitle(coupon.description);
          return (
            <div key={coupon.id} className="flex items-center justify-between gap-4 rounded-lg border border-border bg-secondary px-5 py-4 text-secondary-foreground">
              <div className="min-w-0">
                <p className="font-[var(--font-barlow)] text-lg font-bold uppercase leading-tight">{title}</p>
                <p className="mt-0.5 truncate text-sm text-muted-foreground">{subtitle}</p>
                <p className="mt-1 font-[var(--font-mono)] text-xs font-semibold uppercase text-muted-foreground">{discountLabel(coupon)}</p>
              </div>
              <CopyCodeButton code={coupon.code} tone="secondary" />
            </div>
          );
        })}
      </div>
    </section>
  );
}
