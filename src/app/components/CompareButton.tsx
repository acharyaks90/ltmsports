"use client";

import { Check, Plus } from "lucide-react";

import { useCompare, type ComparableProduct } from "@/lib/store/compare-context";
import type { ProductDto } from "@/lib/store/types";
import type { AssistantProduct } from "@/lib/ai/types";

interface CompareButtonProps {
  product: ProductDto | AssistantProduct | ComparableProduct;
  variant?: "badge" | "button" | "compact";
  className?: string;
}

export function CompareButton({ product, variant = "badge", className = "" }: CompareButtonProps) {
  const { isInCompare, toggleCompare } = useCompare();
  const selected = isInCompare(product.id);

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleCompare(product);
  };

  if (variant === "compact") {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-label={selected ? `Remove ${product.name} from comparison` : `Add ${product.name} to comparison`}
        className={`flex items-center gap-1 rounded px-2 py-1 text-[11px] font-semibold transition-all ${
          selected
            ? "border border-primary bg-primary/10 text-primary hover:bg-primary/20"
            : "border border-border bg-secondary/80 text-muted-foreground hover:border-primary hover:text-foreground"
        } ${className}`}
      >
        {selected ? <Check size={12} className="text-primary" /> : <Plus size={12} />}
        <span>{selected ? "Compare" : "Compare"}</span>
      </button>
    );
  }

  if (variant === "button") {
    return (
      <button
        type="button"
        onClick={handleClick}
        className={`flex h-11 items-center justify-center gap-2 rounded-md px-4 font-semibold text-sm transition-all ${
          selected
            ? "border border-primary bg-primary/15 text-primary hover:bg-primary/25"
            : "border border-border bg-secondary text-foreground hover:border-primary hover:text-primary"
        } ${className}`}
      >
        {selected ? <Check size={16} className="text-primary" /> : <Plus size={16} />}
        <span>{selected ? "Added to Compare" : "＋ Compare"}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={selected ? `Remove ${product.name} from comparison` : `Add ${product.name} to comparison`}
      className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold backdrop-blur transition-all ${
        selected
          ? "border border-primary bg-primary text-primary-foreground shadow-sm hover:bg-[#22f08a]"
          : "border border-border/80 bg-background/90 text-foreground hover:border-primary hover:bg-background"
      } ${className}`}
    >
      {selected ? <Check size={13} /> : <Plus size={13} />}
      <span>{selected ? "Compare" : "Compare"}</span>
    </button>
  );
}
