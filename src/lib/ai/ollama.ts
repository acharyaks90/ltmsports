import "server-only";

const DEFAULT_BASE_URL = "http://127.0.0.1:11434";
const DEFAULT_MODEL = "gemma4:latest";

export interface OllamaToolCall {
  id?: string;
  function: {
    name: string;
    arguments: Record<string, unknown>;
  };
}

export interface OllamaMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
  tool_calls?: OllamaToolCall[];
  tool_name?: string;
}

export interface OllamaTool {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
}

interface OllamaChatResponse {
  message?: OllamaMessage;
  error?: string;
}

export class OllamaUnavailableError extends Error {}

export async function chatWithOllama(
  messages: OllamaMessage[],
  tools: OllamaTool[],
  signal: AbortSignal,
): Promise<OllamaMessage> {
  const baseUrl = (process.env.OLLAMA_BASE_URL ?? DEFAULT_BASE_URL).replace(/\/$/, "");
  let response: Response;

  try {
    response = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.OLLAMA_MODEL ?? DEFAULT_MODEL,
        messages,
        tools,
        stream: false,
        think: false,
        options: { temperature: 0.2, num_ctx: 8192 },
      }),
      cache: "no-store",
      signal,
    });
  } catch (error) {
    throw new OllamaUnavailableError(
      error instanceof Error && error.name === "TimeoutError"
        ? "The shopping assistant took too long to respond."
        : "Ollama is not reachable. Start Ollama and try again.",
    );
  }

  const payload = (await response.json().catch(() => null)) as OllamaChatResponse | null;
  if (!response.ok || !payload?.message) {
    throw new OllamaUnavailableError(payload?.error ?? "Ollama returned an invalid response.");
  }
  return payload.message;
}
