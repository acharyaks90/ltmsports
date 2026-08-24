"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

export function CopyCodeButton({ code, tone = "primary" }: { code: string; tone?: "primary" | "secondary" }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      type="button"
      onClick={copy}
      className={`flex h-9 shrink-0 items-center gap-1.5 rounded-md px-3 text-xs font-semibold uppercase tracking-wide ${tone === "primary" ? "bg-primary-foreground/10 hover:bg-primary-foreground/20" : "bg-foreground/10 hover:bg-foreground/20"}`}
    >
      {copied ? <Check size={13} /> : <Copy size={13} />} {copied ? "Copied" : code}
    </button>
  );
}
