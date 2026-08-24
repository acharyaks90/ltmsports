import type { CatalogFilters, CategoryDto, ProductDto, RecommendationGroupDto } from "./types";

export interface CatalogRepository {
  getCategories(): Promise<CategoryDto[]>;
  getBrands(): Promise<string[]>;
  getCatalogProducts(filters?: CatalogFilters): Promise<{
    products: ProductDto[];
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  }>;
  getProductBySlug(slug: string): Promise<ProductDto | null>;
  getRecommendationGroups(placement: "home" | "product" | "cart" | "products", contextProductId?: string): Promise<RecommendationGroupDto[]>;
}

export class CommerceCatalogClient {
  constructor(private readonly repository: CatalogRepository) {}

  async getCategories(): Promise<CategoryDto[]> {
    return this.repository.getCategories();
  }

  async getBrands(): Promise<string[]> {
    return this.repository.getBrands();
  }

  async getCatalogProducts(filters?: CatalogFilters) {
    return this.repository.getCatalogProducts(filters);
  }

  async getProductBySlug(slug: string): Promise<ProductDto | null> {
    return this.repository.getProductBySlug(slug);
  }

  async getRecommendationGroups(placement: "home" | "product" | "cart" | "products", contextProductId?: string): Promise<RecommendationGroupDto[]> {
    return this.repository.getRecommendationGroups(placement, contextProductId);
  }
}
