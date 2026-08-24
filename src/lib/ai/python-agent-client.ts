import "server-only";

import { OllamaUnavailableError, type OllamaMessage, type OllamaTool } from "./ollama";

const DEFAULT_BASE_URL = "http://127.0.0.1:8000";

interface AgentChatPayload {
  message?: OllamaMessage;
  detail?: string;
}

/**
 * Calls the reusable Python agent service instead of talking to Ollama directly.
 * The Python service owns the Ollama transport (and, later, retrieval augmentation);
 * this app keeps driving the tool-calling loop and executing tools against its own DB.
 */
export async function runAgentChatStep(
  systemPrompt: string,
  messages: OllamaMessage[],
  tools: OllamaTool[],
  signal: AbortSignal,
): Promise<OllamaMessage> {
  const baseUrl = (process.env.PYTHON_AGENT_URL ?? DEFAULT_BASE_URL).replace(/\/$/, "");
  const apiKey = process.env.PYTHON_AGENT_API_KEY;
  let response: Response;

  try {
    response = await fetch(`${baseUrl}/v1/agent/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(apiKey ? { "x-api-key": apiKey } : {}),
      },
      body: JSON.stringify({ system_prompt: systemPrompt, messages, tools }),
      cache: "no-store",
      signal,
    });
  } catch (error) {
    throw new OllamaUnavailableError(
      error instanceof Error && error.name === "TimeoutError"
        ? "The shopping assistant took too long to respond."
        : "The agent service is not reachable. Start the Python agent service and try again.",
    );
  }

  const payload = (await response.json().catch(() => null)) as AgentChatPayload | null;
  if (!response.ok || !payload?.message) {
    throw new OllamaUnavailableError(payload?.detail ?? "The agent service returned an invalid response.");
  }
  return payload.message;
}
