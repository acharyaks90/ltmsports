import type { ProductDto } from "@/../packages/commerce-core/src/types";

export type ChatRole = "user" | "assistant";

// Search criteria the assistant used to find its recommendations, applied to the /products grid.
export interface AssistantCatalogFilters {
  search?: string;
  category?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
}

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export interface AssistantProduct {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  originalPrice: number | null;
  rating: number;
  imageUrl: string;
  stock: number;
  // One-sentence "why this matches" text, set only on the final recommendation list.
  reason?: string;
}

export interface AssistantResponse {
  message: string;
  products: AssistantProduct[];
  suggestions: string[];
  catalogFilters?: AssistantCatalogFilters;
}

export function toAssistantProduct(product: ProductDto): AssistantProduct {
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    brand: product.brand,
    category: product.category.name,
    price: product.price,
    originalPrice: product.originalPrice,
    rating: product.rating,
    imageUrl: product.imageUrl,
    stock: product.stock,
  };
}
