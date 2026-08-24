import { CheckCircle2, MessageSquare, RefreshCw, ShieldCheck, Truck } from "lucide-react";
import { OpenGearGuideButton } from "@/app/components/OpenGearGuideButton";

export function TrustStrip() {
  const trustPoints = [
    {
      icon: Truck,
      title: "Fast Delivery",
      description: "Express dispatch on orders across India",
    },
    {
      icon: RefreshCw,
      title: "Easy Returns",
      description: "30-day hassle-free exchanges & returns",
    },
    {
      icon: ShieldCheck,
      title: "Secure Payments",
      description: "256-bit encrypted checkout & safe pay",
    },
    {
      icon: CheckCircle2,
      title: "Authentic Gear",
      description: "100% genuine products directly from brands",
    },
    {
      icon: MessageSquare,
      title: "Gear Guide AI",
      description: "Contextual advice on picking the right item",
      isAi: true,
    },
  ];

  return (
    <section aria-labelledby="trust-title" className="border-y border-border bg-card/60 py-8 backdrop-blur-sm">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-6 text-center">
          <p className="font-[var(--font-mono)] text-[10px] font-semibold uppercase tracking-widest text-primary">
            Trusted Sports Ecommerce
          </p>
          <h2 id="trust-title" className="font-[var(--font-barlow)] text-2xl font-bold uppercase sm:text-3xl">
            Why shop with LTM Sports?
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 sm:gap-4 lg:gap-6">
          {trustPoints.map((point) => {
            const Icon = point.icon;
            return (
              <div
                key={point.title}
                className="group flex flex-col items-center rounded-lg border border-border/80 bg-background/80 p-4 text-center transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-md"
              >
                <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary transition-transform duration-300 group-hover:scale-110">
                  <Icon size={21} />
                </span>
                <h3 className="font-semibold text-sm leading-snug">{point.title}</h3>
                <p className="mt-1.5 text-xs text-muted-foreground leading-snug">{point.description}</p>
                {point.isAi ? (
                  <OpenGearGuideButton
                    label="Ask AI Assistant"
                    className="mt-2 text-[11px] font-bold text-primary hover:underline focus-visible:outline-none"
                  />
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
