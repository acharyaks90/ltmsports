"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import type { ProductDto } from "@/lib/store/types";
import type { AssistantProduct } from "@/lib/ai/types";

export interface ComparableProduct {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  originalPrice: number | null;
  rating: number;
  reviewCount?: number;
  imageUrl: string;
  stock: number;
  description?: string;
  tag?: string | null;
  tagColor?: string | null;
  reason?: string;
}

export function toComparableProduct(product: ProductDto | AssistantProduct | ComparableProduct): ComparableProduct {
  if ("category" in product && typeof product.category === "object" && product.category !== null) {
    const dto = product as ProductDto;
    return {
      id: dto.id,
      slug: dto.slug,
      name: dto.name,
      brand: dto.brand,
      category: dto.category.name,
      price: dto.price,
      originalPrice: dto.originalPrice,
      rating: dto.rating,
      reviewCount: dto.reviewCount,
      imageUrl: dto.imageUrl,
      stock: dto.stock,
      description: dto.description,
      tag: dto.tag,
      tagColor: dto.tagColor,
    };
  }
  const item = (product as unknown) as Record<string, unknown>;
  return {
    id: String(item.id ?? ""),
    slug: String(item.slug ?? ""),
    name: String(item.name ?? ""),
    brand: String(item.brand ?? ""),
    category: typeof item.category === "string" ? item.category : "Sports",
    price: Number(item.price ?? 0),
    originalPrice: item.originalPrice === null || item.originalPrice === undefined ? null : Number(item.originalPrice),
    rating: Number(item.rating ?? 0),
    reviewCount: typeof item.reviewCount === "number" ? item.reviewCount : undefined,
    imageUrl: String(item.imageUrl ?? ""),
    stock: Number(item.stock ?? 0),
    description: typeof item.description === "string" ? item.description : undefined,
    tag: typeof item.tag === "string" ? item.tag : null,
    tagColor: typeof item.tagColor === "string" ? item.tagColor : null,
    reason: typeof item.reason === "string" ? item.reason : undefined,
  };
}

export const GEAR_GUIDE_COMPARE_EVENT = "gear-guide:ask-compare";
const STORAGE_KEY = "ltm-compare-items";
const MAX_COMPARE_ITEMS = 4;

interface CompareContextType {
  compareItems: ComparableProduct[];
  isCompareModalOpen: boolean;
  addToCompare: (product: ProductDto | AssistantProduct | ComparableProduct) => boolean;
  removeFromCompare: (productId: string) => void;
  toggleCompare: (product: ProductDto | AssistantProduct | ComparableProduct) => void;
  clearCompare: () => void;
  isInCompare: (productId: string) => boolean;
  openCompareModal: () => void;
  closeCompareModal: () => void;
  askGearGuideToChoose: (customMessage?: string) => void;
}

const CompareContext = createContext<CompareContextType | undefined>(undefined);

export function CompareProvider({ children }: { children: ReactNode }) {
  const [compareItems, setCompareItems] = useState<ComparableProduct[]>([]);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as ComparableProduct[];
        if (Array.isArray(parsed)) setCompareItems(parsed.slice(0, MAX_COMPARE_ITEMS));
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  useEffect(() => {
    if (!isMounted) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(compareItems));
    } catch {
      // Ignore storage errors
    }
  }, [compareItems, isMounted]);

  const isInCompare = (productId: string) => {
    return compareItems.some((item) => item.id === productId);
  };

  const addToCompare = (product: ProductDto | AssistantProduct | ComparableProduct): boolean => {
    if (compareItems.length >= MAX_COMPARE_ITEMS) return false;
    const item = toComparableProduct(product);
    if (!isInCompare(item.id)) {
      setCompareItems((prev) => [...prev, item]);
    }
    return true;
  };

  const removeFromCompare = (productId: string) => {
    setCompareItems((prev) => prev.filter((item) => item.id !== productId));
  };

  const toggleCompare = (product: ProductDto | AssistantProduct | ComparableProduct) => {
    const item = toComparableProduct(product);
    if (isInCompare(item.id)) {
      removeFromCompare(item.id);
    } else {
      addToCompare(item);
    }
  };

  const clearCompare = () => {
    setCompareItems([]);
    setIsCompareModalOpen(false);
  };

  const openCompareModal = () => {
    if (compareItems.length > 0) {
      setIsCompareModalOpen(true);
    }
  };

  const closeCompareModal = () => {
    setIsCompareModalOpen(false);
  };

  const askGearGuideToChoose = (customMessage?: string) => {
    if (typeof window === "undefined" || compareItems.length === 0) return;
    const event = new CustomEvent(GEAR_GUIDE_COMPARE_EVENT, {
      detail: {
        items: compareItems,
        message: customMessage,
      },
    });
    window.dispatchEvent(event);
  };

  return (
    <CompareContext.Provider
      value={{
        compareItems,
        isCompareModalOpen,
        addToCompare,
        removeFromCompare,
        toggleCompare,
        clearCompare,
        isInCompare,
        openCompareModal,
        closeCompareModal,
        askGearGuideToChoose,
      }}
    >
      {children}
    </CompareContext.Provider>
  );
}

export function useCompare() {
  const context = useContext(CompareContext);
  if (!context) {
    throw new Error("useCompare must be used within a CompareProvider");
  }
  return context;
}
