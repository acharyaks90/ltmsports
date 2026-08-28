"use client";

import { Bot, ChevronRight, Maximize2, Mic, MessageCircle, Minimize2, Minus, RotateCcw, Send, Sparkles, Star, Volume2, VolumeX, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FormEvent, useEffect, useRef, useState } from "react";

import { formatPrice } from "@/lib/store/format";
import { GEAR_GUIDE_COMPARE_EVENT, useCompare, type ComparableProduct } from "@/lib/store/compare-context";
import type { AssistantProduct, AssistantResponse, ChatRole } from "@/lib/ai/types";
import { ProductCardActions } from "@/app/components/ProductCardActions";

// Minimal shape for the Web Speech API's SpeechRecognition, which isn't in
// TypeScript's DOM lib yet (still vendor-prefixed as webkitSpeechRecognition
// in Chrome/Safari, unsupported in Firefox).
interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onresult: ((event: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

interface DisplayMessage {
  id: string;
  role: ChatRole;
  content: string;
  products?: AssistantProduct[];
  suggestions?: string[];
}

const STORAGE_KEY = "ltm-assistant-chat";

function getContextualSuggestions(pathname: string, compareItems: ComparableProduct[]) {
  if (compareItems.length > 0) {
    return [
      "Which one is right for me?",
      "Compare cushioning and running use",
      "Which offers the best value under ₹10,000?",
    ];
  }
  if (pathname.startsWith("/products/")) {
    return [
      "Is this shoe right for my goals?",
      "What sizes and colors are available?",
      "Compare with similar shoes",
    ];
  }
  if (pathname.startsWith("/cart")) {
    return [
      "Do I have complete workout gear?",
      "Suggest matching accessories",
      "Check available coupon deals",
    ];
  }
  if (pathname.startsWith("/products")) {
    return [
      "Running shoes under ₹10,000",
      "Best shoes for marathon training",
      "Show highest rated recovery gear",
    ];
  }
  return [
    "Running shoes under ₹10,000",
    "Build a beginner yoga kit",
    "Suggest recovery gear",
  ];
}

function getContextualPrompt(pathname: string, compareItems: ComparableProduct[]) {
  if (compareItems.length > 0) {
    return "Want me to help choose between these products?";
  }
  if (pathname.startsWith("/products/")) {
    return "Need help deciding if this gear is right for you?";
  }
  if (pathname.startsWith("/cart")) {
    return "Want me to check whether you have everything you need?";
  }
  if (pathname.startsWith("/products")) {
    return "Looking for gear? I can help you choose.";
  }
  return "Looking for something specific? Tell me your sport, goal and budget.";
}

const welcomeMessage: DisplayMessage = {
  id: "welcome",
  role: "assistant",
  content: "Tell me what you are training for, your budget, and any brand or size preference. I will search the live LTM Sports catalog and recommend what's right for you.",
};

function ProductResult({
  product,
  close,
  highlight,
  compareCheckbox,
}: {
  product: AssistantProduct;
  close: () => void;
  highlight?: string;
  compareCheckbox?: { checked: boolean; onChange: () => void };
}) {
  return (
    <article className="relative grid grid-cols-[72px_minmax(0,1fr)] gap-3 rounded-md border border-border bg-background p-2.5">
      {highlight ? (
        <span className="absolute -top-2 left-2 rounded-full bg-primary px-2 py-0.5 font-[var(--font-mono)] text-[9px] font-semibold uppercase text-primary-foreground">{highlight}</span>
      ) : null}
      {compareCheckbox ? (
        <label className="absolute -top-2 right-2 z-10 flex cursor-pointer items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 text-[9px] font-semibold text-muted-foreground shadow-sm">
          <input
            type="checkbox"
            checked={compareCheckbox.checked}
            onChange={compareCheckbox.onChange}
            className="h-3 w-3 accent-primary"
          />
          Compare
        </label>
      ) : null}
      <div className="relative h-[72px] overflow-hidden rounded bg-secondary">
        <Image src={product.imageUrl} alt={product.name} fill sizes="72px" className="object-cover" />
      </div>
      <div className="min-w-0">
        <p className="truncate font-[var(--font-mono)] text-[9px] uppercase text-muted-foreground">{product.brand} · {product.category}</p>
        <h4 className="line-clamp-2 text-xs font-semibold leading-snug">{product.name}</h4>
        <p className="mt-1 flex items-center gap-1 text-[10px] text-muted-foreground"><Star size={11} className="fill-primary text-primary" /> {product.rating.toFixed(1)}</p>
        <p className="mt-1 font-[var(--font-barlow)] text-base font-bold">{formatPrice(product.price)}</p>
        {product.reason ? <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-muted-foreground">{product.reason}</p> : null}
        <ProductCardActions productId={product.id} stock={product.stock} slug={product.slug} />
        <Link href={`/products/${product.slug}`} onClick={close} className="mt-1.5 flex items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-primary">View full details <ChevronRight size={12} /></Link>
      </div>
    </article>
  );
}

function ComparisonTable({ products, close }: { products: AssistantProduct[]; close: () => void }) {
  return (
    <div className="overflow-x-auto rounded-md border border-border">
      <table className="w-full min-w-[420px] border-collapse text-xs">
        <thead>
          <tr className="border-b border-border bg-secondary">
            <th className="p-2" />
            {products.map((product) => (
              <th key={product.id} className="p-2 text-left align-top">
                <div className="relative h-11 w-11 overflow-hidden rounded bg-background"><Image src={product.imageUrl} alt={product.name} fill sizes="44px" className="object-cover" /></div>
                <p className="mt-1 line-clamp-2 max-w-[110px] text-[10.5px] font-semibold leading-snug">{product.name}</p>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr className="border-b border-border">
            <td className="p-2 text-muted-foreground">Brand</td>
            {products.map((product) => <td key={product.id} className="p-2">{product.brand}</td>)}
          </tr>
          <tr className="border-b border-border">
            <td className="p-2 text-muted-foreground">Rating</td>
            {products.map((product) => (
              <td key={product.id} className="p-2"><span className="flex items-center gap-1"><Star size={11} className="fill-primary text-primary" />{product.rating.toFixed(1)}</span></td>
            ))}
          </tr>
          <tr className="border-b border-border">
            <td className="p-2 text-muted-foreground">Price</td>
            {products.map((product) => <td key={product.id} className="p-2 font-semibold">{formatPrice(product.price)}</td>)}
          </tr>
          {products.some((product) => product.reason) ? (
            <tr className="border-b border-border">
              <td className="p-2 align-top text-muted-foreground">Why</td>
              {products.map((product) => <td key={product.id} className="max-w-[130px] p-2 align-top leading-snug">{product.reason ?? "—"}</td>)}
            </tr>
          ) : null}
          <tr>
            <td className="p-2" />
            {products.map((product) => (
              <td key={product.id} className="p-2">
                <Link href={`/products/${product.slug}`} onClick={close} className="flex h-8 items-center justify-center gap-1 rounded bg-secondary px-2 text-[10.5px] font-semibold hover:bg-primary hover:text-primary-foreground">View <ChevronRight size={11} /></Link>
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

type CompareMode = "compare" | "cheapest" | "best-rated" | "best-for-me";

const compareModes: { id: CompareMode; label: string }[] = [
  { id: "compare", label: "Compare" },
  { id: "cheapest", label: "Cheapest" },
  { id: "best-rated", label: "Best rated" },
  { id: "best-for-me", label: "Best for me" },
];

function rankByPrice(products: AssistantProduct[]) {
  return [...products].sort((a, b) => a.price - b.price);
}

function rankByRating(products: AssistantProduct[]) {
  return [...products].sort((a, b) => b.rating - a.rating);
}

function rankBestForMe(products: AssistantProduct[]) {
  const priceRank = new Map(rankByPrice(products).map((product, index) => [product.id, index]));
  const ratingRank = new Map(rankByRating(products).map((product, index) => [product.id, index]));
  return [...products].sort(
    (a, b) => priceRank.get(a.id)! + ratingRank.get(a.id)! - (priceRank.get(b.id)! + ratingRank.get(b.id)!),
  );
}

function sortForCompareMode(products: AssistantProduct[], mode: CompareMode | undefined) {
  if (mode === "cheapest") return rankByPrice(products);
  if (mode === "best-rated") return rankByRating(products);
  if (mode === "best-for-me") return rankBestForMe(products);
  return products;
}

function highlightLabelFor(mode: CompareMode | undefined): string | undefined {
  if (mode === "cheapest") return "Cheapest pick";
  if (mode === "best-rated") return "Top rated";
  if (mode === "best-for-me") return "Best for you";
  return undefined;
}

export const GEAR_GUIDE_OPEN_EVENT = "gear-guide:open";

export function ShoppingAssistant() {
  const pathname = usePathname();
  const router = useRouter();
  const { compareItems } = useCompare();
  const [open, setOpen] = useState(false);
  const [windowMode, setWindowMode] = useState<"normal" | "maximized" | "minimized">("normal");
  const [messages, setMessages] = useState<DisplayMessage[]>(() => [
    { ...welcomeMessage, suggestions: getContextualSuggestions(pathname, compareItems) },
  ]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [compareState, setCompareState] = useState<Record<string, CompareMode | undefined>>({});
  const [compareSelection, setCompareSelection] = useState<Record<string, string[]>>({});
  const [listening, setListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [ttsSupported, setTtsSupported] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const voiceErrorTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeSuggestions = getContextualSuggestions(pathname, compareItems);
  const contextualTooltip = getContextualPrompt(pathname, compareItems);

  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = sessionStorage.getItem(STORAGE_KEY);
    } catch {
      sessionStorage.removeItem(STORAGE_KEY);
    }
    if (!saved) return;
    const frame = requestAnimationFrame(() => {
      try {
        setMessages(JSON.parse(saved) as DisplayMessage[]);
      } catch {
        sessionStorage.removeItem(STORAGE_KEY);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (messages.length > 1) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-16)));
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, pending]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        setWindowMode("normal");
      }
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [open]);

  useEffect(() => {
    const handleOpenRequest = () => setOpen(true);
    window.addEventListener(GEAR_GUIDE_OPEN_EVENT, handleOpenRequest);
    return () => window.removeEventListener(GEAR_GUIDE_OPEN_EVENT, handleOpenRequest);
  }, []);

  useEffect(() => {
    setVoiceSupported(Boolean(getSpeechRecognitionCtor()));
    setTtsSupported(typeof window !== "undefined" && "speechSynthesis" in window);
  }, []);

  useEffect(() => {
    if (open) return;
    recognitionRef.current?.stop();
    window.speechSynthesis?.cancel();
  }, [open]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      window.speechSynthesis?.cancel();
      if (voiceErrorTimeoutRef.current) clearTimeout(voiceErrorTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    const handleCompareRequest = (event: Event) => {
      const customEvent = event as CustomEvent<{ items: ComparableProduct[]; message?: string }>;
      const items = customEvent.detail?.items || compareItems;
      if (!items || items.length === 0) return;

      setOpen(true);
      const itemListStr = items
        .map((item, idx) => `${idx + 1}. ${item.name} (${item.brand}, ${formatPrice(item.price)}, Rating: ${item.rating})`)
        .join("\n");
      const defaultQuery = `Which one is right for me?\n\nI am comparing these products:\n${itemListStr}\n\nPlease analyze price, rating, cushioning/features, and running use, and tell me which one is right for me.`;
      const finalPrompt = customEvent.detail?.message || defaultQuery;
      
      void sendMessage(finalPrompt, items);
    };

    window.addEventListener(GEAR_GUIDE_COMPARE_EVENT, handleCompareRequest);
    return () => window.removeEventListener(GEAR_GUIDE_COMPARE_EVENT, handleCompareRequest);
  }, [compareItems]);

  if (pathname.startsWith("/admin")) return null;

  const clearChat = () => {
    sessionStorage.removeItem(STORAGE_KEY);
    setMessages([{ ...welcomeMessage, suggestions: activeSuggestions }]);
    setCompareState({});
    setInput("");
  };

  const closeChat = () => {
    setOpen(false);
    setWindowMode("normal");
  };

  const toggleMaximize = () => setWindowMode((current) => (current === "maximized" ? "normal" : "maximized"));
  const toggleMinimize = () => setWindowMode((current) => (current === "minimized" ? "normal" : "minimized"));

  const showVoiceError = (message: string) => {
    if (voiceErrorTimeoutRef.current) clearTimeout(voiceErrorTimeoutRef.current);
    setVoiceError(message);
    voiceErrorTimeoutRef.current = setTimeout(() => setVoiceError(null), 5000);
  };

  const toggleListening = () => {
    if (listening) {
      recognitionRef.current?.stop();
      return;
    }
    const RecognitionCtor = getSpeechRecognitionCtor();
    if (!RecognitionCtor) {
      showVoiceError("Voice input isn't supported in this browser. Try Chrome or Edge.");
      return;
    }
    setVoiceError(null);
    const recognition = new RecognitionCtor();
    recognition.lang = "en-IN";
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => setListening(true);
    recognition.onresult = (event) => {
      let transcript = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        transcript += event.results[i][0].transcript;
      }
      setInput(transcript);
    };
    recognition.onerror = (event) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        showVoiceError("Microphone access was blocked. Allow the mic permission to use voice input.");
      } else if (event.error === "no-speech") {
        showVoiceError("Didn't catch that — try again.");
      } else if (event.error !== "aborted") {
        showVoiceError("Voice input failed. Please try typing instead.");
      }
    };
    recognition.onend = () => {
      setListening(false);
      recognitionRef.current = null;
    };
    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      showVoiceError("Could not start voice input. Please try again.");
    }
  };

  const speak = (text: string) => {
    if (!ttsEnabled || !ttsSupported || !text) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-IN";
    window.speechSynthesis.speak(utterance);
  };

  const toggleTts = () => {
    setTtsEnabled((current) => {
      const next = !current;
      if (!next) window.speechSynthesis?.cancel();
      return next;
    });
  };

  const toggleCompareMode = (messageId: string, mode: CompareMode) => {
    setCompareState((current) => ({ ...current, [messageId]: current[messageId] === mode ? undefined : mode }));
  };

  // Defaults to "everything selected" until the user unchecks a card, so Compare mode
  // still works immediately without forcing a checkbox click first.
  const getCompareSelection = (messageId: string, products: AssistantProduct[]) =>
    compareSelection[messageId] ?? products.map((product) => product.id);

  const toggleCompareSelection = (messageId: string, productId: string, products: AssistantProduct[]) => {
    setCompareSelection((current) => {
      const existing = getCompareSelection(messageId, products);
      const next = existing.includes(productId)
        ? existing.filter((id) => id !== productId)
        : [...existing, productId];
      return { ...current, [messageId]: next };
    });
  };

  const applyCatalogFilters = (payload: AssistantResponse) => {
    if (!payload.products.length || !payload.catalogFilters) return;
    const { search, category, brand, minPrice, maxPrice } = payload.catalogFilters;
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (category) params.set("category", category);
    if (brand) params.set("brand", brand);
    if (minPrice !== undefined) params.set("minPrice", String(minPrice));
    if (maxPrice !== undefined) params.set("maxPrice", String(maxPrice));
    if ([...params.keys()].length) router.push(`/products?${params.toString()}`);
  };

  const sendMessage = async (content: string, attachProducts?: ComparableProduct[]) => {
    const trimmed = content.trim();
    if (!trimmed || pending) return;

    const userMessage: DisplayMessage = { id: crypto.randomUUID(), role: "user", content: trimmed };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInput("");
    setPending(true);

    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages.slice(-16).map(({ role, content: messageContent }) => ({ role, content: messageContent })),
        }),
      });
      const payload = (await response.json()) as AssistantResponse;
      const returnedProducts = payload.products.length > 0 ? payload.products : (attachProducts as AssistantProduct[] | undefined);
      const replyText = payload.message || "The shopping assistant is unavailable.";

      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: replyText,
          products: returnedProducts,
          suggestions: payload.suggestions?.length ? payload.suggestions : activeSuggestions,
        },
      ]);
      applyCatalogFilters(payload);
      speak(replyText);
    } catch {
      const errorText = "I could not reach the shopping assistant. Check that Ollama is running and try again.";
      setMessages((current) => [
        ...current,
        { id: crypto.randomUUID(), role: "assistant", content: errorText, suggestions: activeSuggestions },
      ]);
      speak(errorText);
    } finally {
      setPending(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void sendMessage(input);
  };

  const panelSizeClasses =
    windowMode === "maximized"
      ? "inset-0 md:inset-6 md:h-auto md:w-auto md:rounded-lg md:border"
      : windowMode === "minimized"
        ? "inset-x-0 bottom-0 h-16 md:inset-auto md:bottom-5 md:right-5 md:h-16 md:w-[410px] md:rounded-lg md:border"
        : "inset-0 md:inset-auto md:bottom-5 md:right-5 md:h-[min(860px,calc(100vh-40px))] md:w-[410px] md:rounded-lg md:border";

  return (
    <>
      {open && windowMode !== "minimized" ? (
        <button type="button" aria-label="Close shopping assistant" onClick={closeChat} className="fixed inset-0 z-[60] bg-black/55 md:bg-black/25" />
      ) : null}
      <section
        aria-label="Shopping assistant"
        aria-hidden={!open}
        className={`fixed z-[70] flex flex-col border-border bg-card shadow-2xl transition-all duration-300 ${panelSizeClasses} ${open ? "translate-y-0 md:translate-x-0" : "translate-y-full md:translate-x-[calc(100%+32px)] md:translate-y-0"}`}
      >
        <header className={`flex min-h-16 shrink-0 items-center gap-3 px-4 ${windowMode === "minimized" ? "" : "border-b border-border"}`}>
          <button
            type="button"
            onClick={windowMode === "minimized" ? toggleMinimize : undefined}
            aria-label={windowMode === "minimized" ? "Restore chat" : undefined}
            className={`flex min-w-0 flex-1 items-center gap-3 text-left ${windowMode === "minimized" ? "cursor-pointer" : "cursor-default"}`}
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground"><Bot size={21} /></span>
            <span className="min-w-0 flex-1">
              <h2 className="font-[var(--font-barlow)] text-xl font-bold uppercase leading-none">Gear Guide AI</h2>
              {/* <p className="mt-1 flex items-center gap-1 text-[10px] text-muted-foreground">
                <span className="h-1.5 w-1.5 rounded-full bg-primary animate-ping" /> Context-aware assistance
              </p> */}
            </span>
          </button>
          <button type="button" onClick={clearChat} title="Clear chat" aria-label="Clear chat" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground"><RotateCcw size={17} /></button>
          {ttsSupported ? (
            <button
              type="button"
              onClick={toggleTts}
              title={ttsEnabled ? "Voice replies on" : "Voice replies off"}
              aria-label={ttsEnabled ? "Turn off spoken replies" : "Turn on spoken replies"}
              aria-pressed={ttsEnabled}
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md hover:bg-secondary ${ttsEnabled ? "text-primary" : "text-muted-foreground hover:text-foreground"}`}
            >
              {ttsEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
            </button>
          ) : null}
          <button type="button" onClick={toggleMinimize} title={windowMode === "minimized" ? "Restore" : "Minimize"} aria-label={windowMode === "minimized" ? "Restore chat" : "Minimize chat"} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground"><Minus size={18} /></button>
          <button type="button" onClick={toggleMaximize} title={windowMode === "maximized" ? "Restore" : "Maximize"} aria-label={windowMode === "maximized" ? "Restore chat" : "Maximize chat"} className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground md:flex">
            {windowMode === "maximized" ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>
          <button type="button" onClick={closeChat} aria-label="Close chat" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground"><X size={20} /></button>
        </header>

        {windowMode === "minimized" ? null : (
        <>
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4" aria-live="polite">
        {/* Maximized mode gives the panel the full viewport width, but chat content still
            reads best in a narrow column — stretching bubbles/input edge-to-edge is what
            made the desktop maximized view look broken (one giant unreadable line, and a
            huge dead void either side of it). Centering a max-width column here fixes that
            while leaving normal/minimized mode (already narrow) untouched. */}
        <div className={windowMode === "maximized" ? "mx-auto w-full max-w-2xl space-y-4" : "space-y-4"}>
          {messages.map((message) => (
            <div key={message.id} className={message.role === "user" ? "ml-10" : "mr-3"}>
              <div className={`rounded-lg px-3.5 py-3 text-sm leading-relaxed ${message.role === "user" ? "bg-primary text-primary-foreground font-medium" : "border border-border bg-secondary text-foreground"}`}>
                <p className="whitespace-pre-wrap">{message.content}</p>
              </div>
              {message.products?.length ? (
                <div className="mt-2 space-y-2">
                  {message.products.length > 1 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {compareModes.map(({ id, label }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => toggleCompareMode(message.id, id)}
                          className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${compareState[message.id] === id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-muted-foreground hover:border-primary hover:text-primary"}`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  ) : null}
                  {compareState[message.id] === "compare" ? (
                    getCompareSelection(message.id, message.products).length >= 2 ? (
                      <ComparisonTable
                        products={message.products.filter((product) =>
                          getCompareSelection(message.id, message.products!).includes(product.id),
                        )}
                        close={closeChat}
                      />
                    ) : (
                      <p className="rounded-md border border-border bg-background p-3 text-center text-xs text-muted-foreground">
                        Check at least 2 products below to compare them.
                      </p>
                    )
                  ) : null}
                  {compareState[message.id] !== "compare"
                    ? sortForCompareMode(message.products, compareState[message.id]).map((product, index) => (
                        <ProductResult
                          key={product.id}
                          product={product}
                          close={closeChat}
                          highlight={index === 0 ? (compareState[message.id] ? highlightLabelFor(compareState[message.id]) : "Top Pick") : undefined}
                          compareCheckbox={
                            message.products!.length > 1
                              ? {
                                  checked: getCompareSelection(message.id, message.products!).includes(product.id),
                                  onChange: () => toggleCompareSelection(message.id, product.id, message.products!),
                                }
                              : undefined
                          }
                        />
                      ))
                    : null}
                </div>
              ) : null}
              {message.suggestions?.length && message.id === messages.at(-1)?.id ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  {message.suggestions.map((suggestion) => <button key={suggestion} type="button" disabled={pending} onClick={() => void sendMessage(suggestion)} className="rounded-full border border-border bg-background px-3 py-1.5 text-left text-xs text-muted-foreground hover:border-primary hover:text-primary disabled:opacity-40">{suggestion}</button>)}
                </div>
              ) : null}
            </div>
          ))}
          {pending ? <div className="mr-12 flex items-center gap-2 rounded-lg border border-border bg-secondary px-3.5 py-3 text-sm text-muted-foreground"><Sparkles size={15} className="animate-pulse text-primary" /> Gear Guide is analyzing catalog facts…</div> : null}
        </div>
        </div>

        <form onSubmit={submit} className="border-t border-border p-3">
        <div className={windowMode === "maximized" ? "mx-auto w-full max-w-2xl" : ""}>
          <label className="sr-only" htmlFor="shopping-assistant-input">Ask Gear Guide AI</label>
          <div className="flex items-end gap-2 rounded-lg border border-border bg-background p-2 focus-within:border-primary">
            <input ref={inputRef} id="shopping-assistant-input" value={input} onChange={(event) => setInput(event.target.value)} maxLength={2_000} disabled={pending} placeholder={listening ? "Listening…" : "Ask Gear Guide which product is right for you…"} className="min-h-10 min-w-0 flex-1 bg-transparent px-2 text-sm outline-none placeholder:text-muted-foreground disabled:opacity-50" />
            {voiceSupported ? (
              <button
                type="button"
                onClick={toggleListening}
                disabled={pending}
                aria-pressed={listening}
                aria-label={listening ? "Stop voice input" : "Start voice input"}
                title={listening ? "Stop listening" : "Speak your question"}
                className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-md disabled:cursor-not-allowed disabled:opacity-40 ${listening ? "bg-destructive text-white" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}
              >
                {listening ? <span className="absolute inset-0 animate-ping rounded-md bg-destructive/60" /> : null}
                <Mic size={17} className="relative" />
              </button>
            ) : null}
            <button type="submit" disabled={pending || !input.trim()} aria-label="Send message" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground disabled:cursor-not-allowed disabled:opacity-40"><Send size={17} /></button>
          </div>
          <p className={`mt-2 text-center text-[10px] ${voiceError ? "text-destructive" : "text-muted-foreground"}`}>{voiceError ?? contextualTooltip}</p>
        </div>
        </form>
        </>
        )}
      </section>

      {!open ? (
        // Shifted up above the CompareTray (also fixed bottom-4) so the two floating
        // controls never overlap and both stay independently clickable.
        <div className={`fixed right-4 z-50 flex flex-col items-end gap-2 sm:right-6 ${compareItems.length > 0 ? "bottom-24 sm:bottom-28" : "bottom-4 sm:bottom-6"}`}>
          <div className="hidden max-w-xs animate-bounce rounded-lg border border-border bg-card p-2.5 text-xs text-foreground shadow-lg sm:block">
            <p className="flex items-center gap-1.5 font-medium">
              <Sparkles size={13} className="text-primary" />
              <span>{contextualTooltip}</span>
            </p>
          </div>
          <button type="button" onClick={() => { setOpen(true); setWindowMode("normal"); }} aria-label="Open shopping assistant" className="flex h-14 items-center gap-2 rounded-full bg-primary px-4 font-semibold text-primary-foreground shadow-[0_14px_40px_rgba(0,230,118,0.28)] hover:bg-[#22f08a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
            <MessageCircle size={21} /><span className="hidden sm:inline">Ask Gear Guide AI</span>
            {compareItems.length > 0 ? (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-black/80 px-1 font-[var(--font-mono)] text-[10px] font-bold text-white">
                {compareItems.length}
              </span>
            ) : null}
          </button>
        </div>
      ) : null}
    </>
  );
}
