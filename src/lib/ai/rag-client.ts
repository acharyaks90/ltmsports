import "server-only";

const DEFAULT_BASE_URL = "http://127.0.0.1:8000";

export const PRODUCT_RAG_NAMESPACE = "ltm-products";

export interface RagDocument {
  id: string;
  text: string;
  metadata?: Record<string, unknown>;
}

export interface RagMatch {
  id: string;
  text: string;
  metadata: Record<string, unknown>;
  score: number;
}

function headers(): HeadersInit {
  const apiKey = process.env.PYTHON_AGENT_API_KEY;
  return { "Content-Type": "application/json", ...(apiKey ? { "x-api-key": apiKey } : {}) };
}

function baseUrl(): string {
  return (process.env.PYTHON_AGENT_URL ?? DEFAULT_BASE_URL).replace(/\/$/, "");
}

export async function indexRagDocuments(namespace: string, documents: RagDocument[]): Promise<number> {
  const response = await fetch(`${baseUrl()}/v1/rag/index`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ namespace, documents }),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`RAG index request failed: ${response.status} ${await response.text()}`);
  const payload = (await response.json()) as { indexed: number };
  return payload.indexed;
}

export async function queryRagDocuments(namespace: string, query: string, topK = 4): Promise<RagMatch[]> {
  const response = await fetch(`${baseUrl()}/v1/rag/query`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ namespace, query, top_k: topK }),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`RAG query request failed: ${response.status} ${await response.text()}`);
  const payload = (await response.json()) as { matches: RagMatch[] };
  return payload.matches;
}
