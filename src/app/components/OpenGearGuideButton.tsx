"use client";

import { ArrowRight } from "lucide-react";

import { GEAR_GUIDE_OPEN_EVENT } from "@/app/components/chat/ShoppingAssistant";

export function OpenGearGuideButton({ className, label = "Find my gear" }: { className?: string; label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(GEAR_GUIDE_OPEN_EVENT))}
      className={className}
    >
      {label} <ArrowRight size={17} />
    </button>
  );
}
