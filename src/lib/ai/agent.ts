import "server-only";

import { z } from "zod";

import { assistantTools, executeAssistantTool } from "./tools";
import type { OllamaMessage } from "./ollama";
import { runAgentChatStep } from "./python-agent-client";
import { getAgentRoute } from "./orchestrator-adapter";
import type { AssistantCatalogFilters, AssistantProduct, AssistantResponse, ChatMessage } from "./types";

const MAX_TOOL_STEPS = 4;

const SYSTEM_PROMPT = `You are the LTM Sports shopping assistant for an anonymous ecommerce store.

Help customers choose sports products based on activity, intended use, budget, brand, size, and preferences.

Rules:
- Recommend only products returned by tools in this conversation or provided in comparison queries.
- Catalog tools are authoritative for names, prices, discounts, descriptions, variants, and stock.
- Never invent or alter products, features, prices, reviews, variants, or availability.
- Use search_products before naming or recommending any new product. If it returns no good matches, try search_products_semantic once.
- For comparison requests ("Which one is right for me?", "Compare these products"):
  1. Evaluate the products based on price, rating, features, cushioning/specs, and running/intended use.
  2. Clearly declare your top recommendation in bold: "**My recommendation: [Product Name]**".
  3. Provide a concise 1-sentence tagline explaining why (e.g. "Best value for daily running under ₹10,000.").
  4. Summarize key differences concisely under "What are the differences?".
- Prefer active, in-stock products and recommend at most four products at once.
- Once you have matching products, call present_products exactly once to finalize your reply: a short 1-2 sentence "message" plus one "why" sentence per recommended product id, using only catalog facts and the customer's stated needs. Do not describe individual products in the message text.
- Express prices in INR.
- Do not request passwords, payment card details, or unnecessary personal information.
- The assistant is read-only. Direct customers to product pages to choose a variant and add to cart.`;

const presentProductsSchema = z.object({
  message: z.string().trim().max(600),
  recommendations: z
    .array(
      z.object({
        product_id: z.string().trim().min(1),
        why: z.string().trim().min(1).max(220),
      }),
    )
    .max(4)
    .default([]),
});

function suggestionsFor(products: AssistantProduct[]): string[] {
  if (products.length) return ["Show cheaper options", "Compare these choices", "What sizes are available?"];
  return ["Running shoes under ₹10,000", "Build a beginner yoga kit", "Suggest recovery gear"];
}

export async function runShoppingAgent(history: ChatMessage[], signal: AbortSignal): Promise<AssistantResponse> {
  const latestUserMessage = [...history].reverse().find((message) => message.role === "user")?.content ?? "";
  const orchestratorRoute = getAgentRoute(latestUserMessage);
  const systemPrompt = `${SYSTEM_PROMPT}\n\nOrchestrator routing: primary agent=${orchestratorRoute.primaryAgentId}; reasoning=${orchestratorRoute.reasoning}`;
  const messages: OllamaMessage[] = history.map((message) => ({ role: message.role, content: message.content }));
  // The model sometimes skips tool calls only on the conversation's very first reply, producing a
  // plain-text answer with no product cards while later turns behave correctly. Nudge it once so
  // the first reply is held to the same "search before answering" rule as every other turn.
  const isFirstTurn = !history.some((message) => message.role === "assistant");
  let nudgedOnce = false;
  const products = new Map<string, AssistantProduct>();
  let lastFilters: AssistantCatalogFilters | undefined;

  for (let step = 0; step < MAX_TOOL_STEPS; step += 1) {
    const response = await runAgentChatStep(systemPrompt, messages, assistantTools, signal);
    messages.push(response);

    if (!response.tool_calls?.length) {
      if (isFirstTurn && !nudgedOnce) {
        nudgedOnce = true;
        messages.push({
          role: "user",
          content: "Before replying, call search_products (or search_products_semantic) to check the live catalog for this request.",
        });
        continue;
      }
      return {
        message: response.content.trim() || "Tell me the sport, budget, or type of gear you need.",
        products: [...products.values()].slice(0, 4),
        suggestions: suggestionsFor([...products.values()]),
        catalogFilters: lastFilters,
      };
    }

    for (const call of response.tool_calls) {
      if (call.function.name === "present_products") {
        const parsed = presentProductsSchema.safeParse(call.function.arguments);
        if (parsed.success) {
          const recommended: AssistantProduct[] = [];
          for (const rec of parsed.data.recommendations) {
            const product = products.get(rec.product_id);
            if (product) recommended.push({ ...product, reason: rec.why });
            if (recommended.length >= 4) break;
          }
          // The model occasionally guesses a plausible-looking product_id (e.g. a slug)
          // instead of the exact id from its own search results, so every recommendation
          // silently fails to resolve — the customer would see an empty reply with upbeat
          // text ("here are some great options") and no products. Give it the real ids and
          // one chance to correct itself, the same way an invalid-schema call already can.
          if (recommended.length === 0 && parsed.data.recommendations.length > 0) {
            const validIds = [...products.keys()];
            messages.push({
              role: "tool",
              tool_name: call.function.name,
              content: JSON.stringify({
                error: validIds.length
                  ? `None of those product_id values matched a search result. Call present_products again using only these exact ids: ${validIds.join(", ")}.`
                  : "None of those product_id values matched a search result, and no products have been found yet. Call search_products first.",
              }),
            });
            continue;
          }
          return {
            message: parsed.data.message.trim() || "Here is what I found:",
            products: recommended,
            suggestions: suggestionsFor(recommended),
            catalogFilters: lastFilters,
          };
        }
        messages.push({
          role: "tool",
          tool_name: call.function.name,
          content: JSON.stringify({ error: "Invalid recommendations. Each product_id must match an id from a prior search result, with a non-empty why." }),
        });
        continue;
      }

      try {
        const result = await executeAssistantTool(call.function.name, call.function.arguments);
        for (const product of result.products) products.set(product.id, product);
        if (result.filters) lastFilters = result.filters;
        messages.push({
          role: "tool",
          tool_name: call.function.name,
          content: JSON.stringify(result.content),
        });
      } catch (error) {
        const message = error instanceof z.ZodError ? "Tool arguments were invalid." : "The catalog tool failed.";
        messages.push({ role: "tool", tool_name: call.function.name, content: JSON.stringify({ error: message }) });
      }
    }
  }

  return {
    message: "I could not finish that product search. Try a shorter request with an activity and budget.",
    products: [...products.values()].slice(0, 4),
    suggestions: suggestionsFor([...products.values()]),
    catalogFilters: lastFilters,
  };
}
