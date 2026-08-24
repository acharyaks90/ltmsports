"use client";

import { ChevronRight, Sparkles, Star, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect } from "react";

import { useCompare } from "@/lib/store/compare-context";
import { formatPrice } from "@/lib/store/format";
import { ProductCardActions } from "@/app/components/ProductCardActions";

export function CompareModal() {
  const { compareItems, isCompareModalOpen, closeCompareModal, removeFromCompare, askGearGuideToChoose } = useCompare();

  useEffect(() => {
    if (!isCompareModalOpen) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCompareModal();
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [isCompareModalOpen, closeCompareModal]);

  if (!isCompareModalOpen || compareItems.length === 0) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
        onClick={closeCompareModal}
        aria-hidden="true"
      />

      {/* Modal Card */}
      <div className="relative z-10 flex max-h-[90vh] w-full max-w-5xl flex-col rounded-xl border border-border bg-card shadow-2xl overflow-hidden animate-in fade-in zoom-in-95">
        {/* Header */}
        <header className="flex items-center justify-between border-b border-border p-4 sm:px-6">
          <div>
            <span className="font-[var(--font-mono)] text-xs uppercase text-primary">Core Ecommerce Compare</span>
            <h2 className="font-[var(--font-barlow)] text-2xl font-bold uppercase sm:text-3xl">
              What are the differences?
            </h2>
          </div>
          <button
            type="button"
            onClick={closeCompareModal}
            aria-label="Close compare view"
            className="flex h-10 w-10 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <X size={20} />
          </button>
        </header>

        {/* Banner linking to Gear Guide AI */}
        <div className="flex flex-col gap-2 border-b border-border bg-primary/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Sparkles size={14} />
            </span>
            <p className="text-xs font-medium text-foreground">
              Need help deciding? <span className="font-semibold text-primary">Gear Guide AI</span> can analyze these choices for your specific sport, budget, and training goals.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              closeCompareModal();
              askGearGuideToChoose();
            }}
            className="flex shrink-0 items-center justify-center gap-1.5 rounded-md bg-primary px-3.5 py-1.5 text-xs font-bold text-primary-foreground hover:bg-[#22f08a]"
          >
            <Sparkles size={13} />
            <span>Which one is right for me?</span>
          </button>
        </div>

        {/* Side-by-side comparison table */}
        <div className="flex-1 overflow-x-auto overflow-y-auto p-4 sm:p-6">
          <table className="w-full min-w-[600px] border-collapse text-xs sm:text-sm">
            <thead>
              <tr>
                <th className="w-32 p-3 text-left font-mono text-xs uppercase text-muted-foreground align-top">Product</th>
                {compareItems.map((item) => (
                  <th key={item.id} className="min-w-[180px] p-3 text-left align-top">
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => removeFromCompare(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="absolute right-0 top-0 z-10 rounded-full bg-secondary p-1 text-muted-foreground hover:bg-destructive hover:text-white"
                      >
                        <X size={13} />
                      </button>
                      <div className="relative h-28 w-28 overflow-hidden rounded-lg bg-secondary">
                        <Image src={item.imageUrl} alt={item.name} fill sizes="112px" className="object-cover" />
                      </div>
                      <p className="mt-2 font-[var(--font-mono)] text-[10px] uppercase text-muted-foreground">
                        {item.brand}
                      </p>
                      <h3 className="font-semibold text-sm leading-snug line-clamp-2 mt-0.5">
                        {item.name}
                      </h3>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              <tr>
                <td className="p-3 font-medium text-muted-foreground">Price</td>
                {compareItems.map((item) => (
                  <td key={item.id} className="p-3 font-bold font-[var(--font-barlow)] text-lg">
                    {formatPrice(item.price)}
                    {item.originalPrice ? (
                      <span className="ml-1.5 text-xs text-muted-foreground line-through font-normal">
                        {formatPrice(item.originalPrice)}
                      </span>
                    ) : null}
                  </td>
                ))}
              </tr>

              <tr>
                <td className="p-3 font-medium text-muted-foreground">Rating</td>
                {compareItems.map((item) => (
                  <td key={item.id} className="p-3">
                    <span className="flex items-center gap-1 font-semibold">
                      <Star size={13} fill="#f59e0b" stroke="#f59e0b" />
                      {item.rating.toFixed(1)}
                      {item.reviewCount ? (
                        <span className="text-xs font-normal text-muted-foreground">({item.reviewCount})</span>
                      ) : null}
                    </span>
                  </td>
                ))}
              </tr>

              <tr>
                <td className="p-3 font-medium text-muted-foreground">Category</td>
                {compareItems.map((item) => (
                  <td key={item.id} className="p-3">{item.category}</td>
                ))}
              </tr>

              <tr>
                <td className="p-3 font-medium text-muted-foreground">Availability</td>
                {compareItems.map((item) => (
                  <td key={item.id} className="p-3 font-semibold">
                    <span className={item.stock > 0 ? "text-primary" : "text-destructive"}>
                      {item.stock > 0 ? "In stock" : "Out of stock"}
                    </span>
                  </td>
                ))}
              </tr>

              {compareItems.some((item) => item.description) ? (
                <tr>
                  <td className="p-3 font-medium text-muted-foreground align-top">Overview</td>
                  {compareItems.map((item) => (
                    <td key={item.id} className="p-3 text-xs leading-relaxed text-muted-foreground align-top">
                      {item.description || item.reason || "High performance sports gear."}
                    </td>
                  ))}
                </tr>
              ) : null}

              <tr>
                <td className="p-3 font-medium text-muted-foreground align-top">Actions</td>
                {compareItems.map((item) => (
                  <td key={item.id} className="p-3 align-top">
                    <ProductCardActions productId={item.id} stock={item.stock} slug={item.slug} />
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
