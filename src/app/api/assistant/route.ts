import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";

import { runShoppingAgent } from "@/lib/ai/agent";
import { OllamaUnavailableError } from "@/lib/ai/ollama";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const requestSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(2_000),
      }),
    )
    .min(1)
    .max(16),
});

const rateLimits = new Map<string, { count: number; resetAt: number }>();
const RATE_WINDOW_MS = 5 * 60 * 1000;
const RATE_LIMIT = 20;

function consumeRateLimit(key: string) {
  const now = Date.now();
  const current = rateLimits.get(key);
  if (!current || current.resetAt <= now) {
    rateLimits.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (current.count >= RATE_LIMIT) return false;
  current.count += 1;
  return true;
}

export async function POST(request: Request) {
  const requestHeaders = await headers();
  const origin = requestHeaders.get("origin");
  if (origin && new URL(origin).host !== new URL(request.url).host) {
    return NextResponse.json({ message: "Cross-origin requests are not allowed." }, { status: 403 });
  }

  const contentLength = Number(requestHeaders.get("content-length") ?? 0);
  if (contentLength > 32_000) {
    return NextResponse.json({ message: "The conversation is too large." }, { status: 413 });
  }

  const clientKey = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!consumeRateLimit(clientKey)) {
    return NextResponse.json({ message: "Too many assistant requests. Try again in a few minutes." }, { status: 429 });
  }

  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ message: "Invalid chat request." }, { status: 400 });
  }

  try {
    const result = await runShoppingAgent(parsed.data.messages, AbortSignal.timeout(45_000));
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof OllamaUnavailableError ? error.message : "The shopping assistant is temporarily unavailable.";
    return NextResponse.json({ message, products: [], suggestions: [] }, { status: 503 });
  }
}
