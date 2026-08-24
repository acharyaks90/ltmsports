"use client";

import { Bot, SlidersHorizontal, Sparkles, X } from "lucide-react";
import Image from "next/image";

import { useCompare } from "@/lib/store/compare-context";

export function CompareTray() {
  const { compareItems, removeFromCompare, clearCompare, openCompareModal, askGearGuideToChoose } = useCompare();

  if (compareItems.length === 0) return null;

  return (
    <div className="fixed bottom-4 left-1/2 z-40 -translate-x-1/2 w-[calc(100%-2rem)] max-w-2xl rounded-xl border border-border bg-card/95 p-3 shadow-2xl backdrop-blur-xl transition-all duration-300 animate-in fade-in slide-in-from-bottom-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Selected Products Thumbnails */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          <div className="flex shrink-0 items-center gap-1.5 border-r border-border pr-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary font-[var(--font-mono)] text-xs font-bold text-primary-foreground">
              {compareItems.length}
            </span>
            <span className="font-[var(--font-barlow)] text-sm font-bold uppercase tracking-wide">
              Selected
            </span>
          </div>

          <div className="flex items-center gap-2">
            {compareItems.map((item) => (
              <div key={item.id} className="group relative h-11 w-11 shrink-0 overflow-hidden rounded-md border border-border bg-secondary">
                <Image src={item.imageUrl} alt={item.name} fill sizes="44px" className="object-cover" />
                <button
                  type="button"
                  onClick={() => removeFromCompare(item.id)}
                  aria-label={`Remove ${item.name}`}
                  className="absolute inset-0 flex items-center justify-center bg-black/60 opacity-0 transition-opacity group-hover:opacity-100"
                >
                  <X size={14} className="text-white" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={clearCompare}
            className="px-2.5 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground"
          >
            Clear
          </button>

          <button
            type="button"
            onClick={openCompareModal}
            className="flex h-9 items-center gap-1.5 rounded-md border border-border bg-secondary px-3.5 text-xs font-bold hover:border-primary hover:bg-background"
          >
            <SlidersHorizontal size={14} />
            <span>Compare ({compareItems.length})</span>
          </button>

          <button
            type="button"
            onClick={() => askGearGuideToChoose()}
            className="flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-xs font-bold text-primary-foreground shadow-md transition-transform hover:bg-[#22f08a] active:scale-95"
          >
            <Sparkles size={14} />
            <span>Ask Gear Guide</span>
          </button>
        </div>
      </div>
    </div>
  );
}
