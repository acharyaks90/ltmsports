import "server-only";

import { z } from "zod";

import { getCatalogProducts, getCategories, getProductBySlug } from "@/lib/store/catalog";

import type { OllamaTool } from "./ollama";
import { PRODUCT_RAG_NAMESPACE, queryRagDocuments } from "./rag-client";
import { toAssistantProduct, type AssistantCatalogFilters, type AssistantProduct } from "./types";

const searchSchema = z.object({
  query: z.string().trim().max(120).optional().default(""),
  category: z.string().trim().max(80).optional(),
  brand: z.string().trim().max(80).optional(),
  min_price_rupees: z.coerce.number().min(0).max(10_000_000).optional(),
  max_price_rupees: z.coerce.number().min(0).max(10_000_000).optional(),
  limit: z.coerce.number().int().min(1).max(6).optional().default(4),
});

const detailsSchema = z.object({ slug: z.string().trim().min(1).max(160) });

const semanticSearchSchema = z.object({
  query: z.string().trim().min(1).max(200),
  limit: z.coerce.number().int().min(1).max(6).optional().default(4),
});

export const assistantTools: OllamaTool[] = [
  {
    type: "function",
    function: {
      name: "search_products",
      description: "Search active, in-stock LTM Sports products by need, category, brand, and INR budget. Use this before recommending products.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "Short product or activity keywords, such as running, yoga, recovery, shoes, or bottle." },
          category: { type: "string", description: "Optional category slug from list_categories." },
          brand: { type: "string", description: "Optional exact brand name." },
          min_price_rupees: { type: "number", description: "Minimum budget in INR, not paise." },
          max_price_rupees: { type: "number", description: "Maximum budget in INR, not paise." },
          limit: { type: "integer", minimum: 1, maximum: 6 },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_categories",
      description: "List active catalog categories and their slugs. Use when the customer's activity does not map clearly to a category.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "get_product_details",
      description: "Get authoritative details, stock, sizes, and colors for one product already returned by search_products.",
      parameters: {
        type: "object",
        properties: { slug: { type: "string", description: "Exact product slug returned by search_products." } },
        required: ["slug"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_products_semantic",
      description: "Fallback semantic search for vague needs that search_products misses, such as 'something for cold morning runs' or 'gear for switching from running to swimming'. Use only after search_products returns no good matches.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "Natural language description of the customer's need." },
          limit: { type: "integer", minimum: 1, maximum: 6 },
        },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "present_products",
      description:
        "Finalize your reply once you have matching products from search_products or search_products_semantic. Call this exactly once instead of describing products in plain text.",
      parameters: {
        type: "object",
        properties: {
          message: { type: "string", description: "Short 1-2 sentence intro or clarification, no per-product details." },
          recommendations: {
            type: "array",
            maxItems: 4,
            items: {
              type: "object",
              properties: {
                product_id: { type: "string", description: "Exact id field from a prior search_products, search_products_semantic, or get_product_details result." },
                why: { type: "string", description: "One sentence, catalog facts only, explaining why this product matches the customer's stated need." },
              },
              required: ["product_id", "why"],
            },
          },
        },
        required: ["message", "recommendations"],
      },
    },
  },
];

export interface ToolResult {
  content: unknown;
  products: AssistantProduct[];
  // Search criteria that produced these products, used to sync the /products grid to the chat.
  filters?: AssistantCatalogFilters;
}

async function searchProducts(input: unknown): Promise<ToolResult> {
  const values = searchSchema.parse(input);
  const categories = await getCategories();
  const requestedCategory = values.category?.toLowerCase();
  const query = values.query.toLowerCase();
  // "running" was previously in footwear's terms, but it describes an activity, not a
  // product type — it hijacked broader queries like "running gear to complete my kit"
  // into a footwear-only search even when the customer already has shoes and wants
  // complementary items. "shoe"/"shoes"/"sneaker" already catch genuine footwear intent.
  const inferredCategory = [
    { slug: "footwear", terms: ["shoe", "shoes", "sneaker"] },
    { slug: "yoga", terms: ["yoga", "mat", "block"] },
    { slug: "recovery", terms: ["recovery", "foam roller", "mobility"] },
    { slug: "hydration", terms: ["bottle", "shaker", "hydration"] },
    { slug: "bags", terms: ["bag", "backpack", "duffle"] },
    { slug: "wearables", terms: ["watch", "tracker", "wearable"] },
    { slug: "audio", terms: ["headphone", "earphone", "audio"] },
    { slug: "swimming", terms: ["swim", "goggle"] },
  ].find((entry) => entry.terms.some((term) => query.includes(term)))?.slug;
  const requestedCategoryMatch = requestedCategory
    ? categories.find(
        (category) =>
          category.slug.toLowerCase() === requestedCategory ||
          category.name.toLowerCase() === requestedCategory ||
          requestedCategory.includes(category.slug.toLowerCase()) ||
          requestedCategory.includes(category.name.toLowerCase()),
      )
    : undefined;
  const matchedCategory =
    requestedCategoryMatch ?? categories.find((category) => category.slug === inferredCategory);
  const commonFilters = {
    category: matchedCategory?.slug,
    brand: values.brand,
    minPrice: values.min_price_rupees === undefined ? undefined : Math.round(values.min_price_rupees * 100),
    maxPrice: values.max_price_rupees === undefined ? undefined : Math.round(values.max_price_rupees * 100),
    inStock: true,
    pageSize: values.limit,
    sort: "rating" as const,
  };

  const candidates = new Map<string, AssistantProduct>();
  const searches = values.query
    ? [values.query, ...values.query.toLowerCase().split(/\s+/).filter((term) => term.length >= 3), ""]
    : [""];

  // Track which search pass actually produced matches: the full query and its individual
  // words are tried before falling back to category/price alone, but only the pass that
  // found something should be echoed back to the storefront filters below — otherwise a
  // phrase that only matched via the empty-string/category fallback would be replayed as a
  // literal search on the grid and wipe out the very results the assistant just showed.
  let matchedSearchTerm: string | undefined;

  for (const search of searches) {
    const result = await getCatalogProducts({ ...commonFilters, search: search || undefined });
    if (result.products.length && matchedSearchTerm === undefined) matchedSearchTerm = search || undefined;
    for (const product of result.products) {
      if (!candidates.has(product.id)) candidates.set(product.id, toAssistantProduct(product));
      if (candidates.size >= values.limit) break;
    }
    if (candidates.size >= values.limit) break;
  }

  const products = [...candidates.values()].slice(0, values.limit);
  const modelProducts = products.map((product) => ({
    id: product.id,
    slug: product.slug,
    name: product.name,
    brand: product.brand,
    category: product.category,
    price_inr: product.price / 100,
    original_price_inr: product.originalPrice === null ? null : product.originalPrice / 100,
    rating: product.rating,
    stock: product.stock,
  }));
  return {
    products,
    filters: {
      search: matchedSearchTerm,
      category: matchedCategory?.slug,
      brand: values.brand,
      minPrice: values.min_price_rupees,
      maxPrice: values.max_price_rupees,
    },
    content: {
      products: modelProducts,
      result_count: products.length,
      currency: "INR",
      note: products.length ? "price_inr values are rupees. All prices and stock are current catalog values." : "No products matched. Ask a clarifying question or try a broader category or budget.",
    },
  };
}

async function listCategories(): Promise<ToolResult> {
  const categories = await getCategories();
  return {
    products: [],
    content: { categories: categories.map(({ name, slug, description }) => ({ name, slug, description })) },
  };
}

async function getProductDetails(input: unknown): Promise<ToolResult> {
  const { slug } = detailsSchema.parse(input);
  const product = await getProductBySlug(slug);
  if (!product) return { products: [], content: { error: "Product not found or inactive." } };
  const assistantProduct = toAssistantProduct(product);
  return {
    products: [assistantProduct],
    content: {
      product: {
        id: assistantProduct.id,
        slug: assistantProduct.slug,
        name: assistantProduct.name,
        brand: assistantProduct.brand,
        category: assistantProduct.category,
        price_inr: assistantProduct.price / 100,
        original_price_inr: assistantProduct.originalPrice === null ? null : assistantProduct.originalPrice / 100,
        rating: assistantProduct.rating,
        stock: assistantProduct.stock,
      },
      description: product.description,
      variants: product.variants?.filter((variant) => variant.stock > 0),
    },
  };
}

async function semanticSearchProducts(input: unknown): Promise<ToolResult> {
  const { query, limit } = semanticSearchSchema.parse(input);

  let matches: Awaited<ReturnType<typeof queryRagDocuments>>;
  try {
    matches = await queryRagDocuments(PRODUCT_RAG_NAMESPACE, query, limit);
  } catch {
    return { products: [], content: { error: "Semantic search is unavailable right now. Try search_products with different keywords." } };
  }

  const products = new Map<string, AssistantProduct>();
  for (const match of matches) {
    const slug = typeof match.metadata.slug === "string" ? match.metadata.slug : undefined;
    if (!slug) continue;
    const product = await getProductBySlug(slug);
    if (product && product.stock > 0) products.set(product.id, toAssistantProduct(product));
  }

  const list = [...products.values()].slice(0, limit);
  const modelProducts = list.map((product) => ({
    id: product.id,
    slug: product.slug,
    name: product.name,
    brand: product.brand,
    category: product.category,
    price_inr: product.price / 100,
    original_price_inr: product.originalPrice === null ? null : product.originalPrice / 100,
    rating: product.rating,
    stock: product.stock,
  }));
  return {
    products: list,
    filters: { search: query },
    content: {
      products: modelProducts,
      result_count: list.length,
      currency: "INR",
      note: list.length ? "price_inr values are rupees. All prices and stock are current catalog values." : "No products matched. Ask a clarifying question or try a broader category or budget.",
    },
  };
}

export async function executeAssistantTool(name: string, input: unknown): Promise<ToolResult> {
  if (name === "search_products") return searchProducts(input);
  if (name === "list_categories") return listCategories();
  if (name === "get_product_details") return getProductDetails(input);
  if (name === "search_products_semantic") return semanticSearchProducts(input);
  return { products: [], content: { error: "Unknown tool." } };
}
