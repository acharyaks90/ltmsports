import { Cpu, Info, Layers3, Sparkles } from "lucide-react";

import type { RecommendationGroupDto } from "@/lib/store/types";

import { StoreProductCard } from "./StoreProductCard";

const strategyStyle = {
  content: { label: "Curated discovery", icon: Cpu, color: "#00e676" },
  collaborative: { label: "Training companions", icon: Layers3, color: "#38bdf8" },
  hybrid: { label: "Kit builder", icon: Sparkles, color: "#f59e0b" },
};

export function StoreRecommendationGroup({ group, wishlistedIds }: { group: RecommendationGroupDto; wishlistedIds?: Set<string> }) {
  const style = strategyStyle[group.strategy];
  const Icon = style.icon;

  return (
    <section aria-labelledby={`${group.id}-title`} className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 flex w-fit items-center gap-1.5 rounded-md border px-2 py-1 font-[var(--font-mono)] text-[10px] font-semibold uppercase" style={{ color: style.color, borderColor: `${style.color}55`, backgroundColor: `${style.color}12` }}>
            <Icon size={13} /> {style.label}
          </p>
          <h2 id={`${group.id}-title`} className="font-[var(--font-barlow)] text-2xl font-bold uppercase sm:text-3xl">{group.title}</h2>
          <p className="text-sm text-muted-foreground">{group.subtitle}</p>
        </div>
        <details className="group/details max-w-md text-sm text-muted-foreground">
          <summary className="flex cursor-pointer list-none items-center gap-2 rounded-md px-3 py-2 hover:bg-secondary"><Info size={15} /> How this collection works</summary>
          <div className="mt-2 rounded-md border border-border bg-secondary p-3">
            <p className="font-medium text-foreground">{group.signal}</p>
            <p className="mt-1 text-xs leading-relaxed">{group.helpText}</p>
          </div>
        </details>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        {group.products.map((product) => <StoreProductCard key={product.id} product={product} wishlisted={wishlistedIds?.has(product.id)} />)}
      </div>
    </section>
  );
}
