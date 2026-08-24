import { asc, eq } from "drizzle-orm";

import { client, db } from "@/lib/db";
import { categories, products } from "@/lib/db/schema";

// Not "server-only": this runs standalone via tsx, not inside Next's server bundle.
const DEFAULT_PYTHON_AGENT_URL = "http://127.0.0.1:8000";
const RAG_NAMESPACE = "ltm-products";
const BATCH_SIZE = 50;

interface RagDocument {
  id: string;
  text: string;
  metadata: Record<string, unknown>;
}

async function loadCatalogDocuments(): Promise<RagDocument[]> {
  const rows = await db
    .select({
      id: products.id,
      slug: products.slug,
      name: products.name,
      brand: products.brand,
      description: products.description,
      categoryName: categories.name,
      categorySlug: categories.slug,
    })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(eq(products.active, true))
    .orderBy(asc(products.name));

  return rows.map((row) => ({
    id: row.id,
    text: `${row.name} by ${row.brand}, category ${row.categoryName}. ${row.description}`,
    metadata: { slug: row.slug, category: row.categorySlug, brand: row.brand },
  }));
}

async function indexBatch(documents: RagDocument[]): Promise<number> {
  const baseUrl = (process.env.PYTHON_AGENT_URL ?? DEFAULT_PYTHON_AGENT_URL).replace(/\/$/, "");
  const apiKey = process.env.PYTHON_AGENT_API_KEY;
  const response = await fetch(`${baseUrl}/v1/rag/index`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(apiKey ? { "x-api-key": apiKey } : {}) },
    body: JSON.stringify({ namespace: RAG_NAMESPACE, documents }),
  });
  if (!response.ok) throw new Error(`RAG index request failed: ${response.status} ${await response.text()}`);
  const payload = (await response.json()) as { indexed: number };
  return payload.indexed;
}

export async function indexCatalogForRag(): Promise<number> {
  const documents = await loadCatalogDocuments();
  let indexed = 0;
  for (let i = 0; i < documents.length; i += BATCH_SIZE) {
    indexed += await indexBatch(documents.slice(i, i + BATCH_SIZE));
  }
  return indexed;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const indexed = await indexCatalogForRag();
  console.log(`Indexed ${indexed} products into the "${RAG_NAMESPACE}" RAG namespace.`);
  client.close();
}

