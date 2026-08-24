import { Bot, Flame, Sparkles, Tag, Trophy } from "lucide-react";
import Link from "next/link";
import { OpenGearGuideButton } from "@/app/components/OpenGearGuideButton";

export function DiscoveryWidget() {
  const discoveryPaths = [
    {
      title: "Best Sellers",
      subtitle: "Most popular gear",
      icon: Flame,
      emoji: "🔥",
      href: "/products?sort=rating",
      badge: "Popular",
    },
    {
      title: "New Arrivals",
      subtitle: "Latest additions",
      icon: Sparkles,
      emoji: "✨",
      href: "/products?sort=name",
      badge: "Fresh",
    },
    {
      title: "Deals",
      subtitle: "Best value prices",
      icon: Tag,
      emoji: "💰",
      href: "/products?sort=price-asc",
      badge: "Offers",
    },
    {
      title: "Top Rated",
      subtitle: "4.5+ star reviews",
      icon: Trophy,
      emoji: "🏆",
      href: "/products?sort=rating",
      badge: "Top picks",
    },
  ];

  return (
    <section aria-labelledby="discovery-widget-title" className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-4">
        <p className="font-[var(--font-mono)] text-[10px] font-semibold uppercase tracking-widest text-primary">
          Discovery Paths
        </p>
        <h2 id="discovery-widget-title" className="font-[var(--font-barlow)] text-3xl font-bold uppercase sm:text-4xl">
          Shop What’s Right for You
        </h2>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 sm:gap-4">
        {discoveryPaths.map((path) => (
          <Link
            key={path.title}
            href={path.href}
            className="group flex flex-col justify-between rounded-lg border border-border bg-card p-4 transition-all duration-300 hover:-translate-y-1 hover:border-primary/60 hover:shadow-lg"
          >
            <div className="flex items-center justify-between">
              <span className="text-xl" role="img" aria-label={path.title}>
                {path.emoji}
              </span>
              <span className="font-[var(--font-mono)] text-[9px] font-bold uppercase text-muted-foreground group-hover:text-primary">
                {path.badge}
              </span>
            </div>
            <div className="mt-4">
              <h3 className="font-bold text-sm leading-snug group-hover:text-primary">{path.title}</h3>
              <p className="mt-0.5 text-xs text-muted-foreground">{path.subtitle}</p>
            </div>
          </Link>
        ))}

        {/* 🤖 Recommended for You (AI-powered card) */}
        <div className="group relative flex flex-col justify-between overflow-hidden rounded-lg border border-primary/50 bg-gradient-to-br from-primary/15 via-card to-card p-4 transition-all duration-300 hover:-translate-y-1 hover:border-primary hover:shadow-[0_0_20px_rgba(0,230,118,0.2)]">
          <div className="flex items-center justify-between">
            <span className="text-xl" role="img" aria-label="Recommended for You">
              🤖
            </span>
            <span className="rounded-full bg-primary px-2 py-0.5 font-[var(--font-mono)] text-[9px] font-bold uppercase text-primary-foreground animate-pulse">
              AI Powered
            </span>
          </div>
          <div className="mt-4">
            <h3 className="font-bold text-sm leading-snug text-foreground group-hover:text-primary">
              Recommended for You
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">Tailored by Gear Guide</p>
            <OpenGearGuideButton
              label="Ask Gear Guide →"
              className="mt-2 inline-block text-[11px] font-bold text-primary hover:underline focus-visible:outline-none"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
