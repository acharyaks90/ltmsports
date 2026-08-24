import { describe, expect, it } from "vitest";

import { CommerceCatalogClient, type CatalogRepository } from "./catalog";
import type { CategoryDto } from "./types";

describe("CommerceCatalogClient", () => {
  it("delegates categories to the repository", async () => {
    const categories: CategoryDto[] = [{ id: "1", name: "Footwear", slug: "footwear", description: "Running and training shoes" }];
    const repository: CatalogRepository = {
      getCategories: async () => categories,
      getBrands: async () => [],
      getCatalogProducts: async () => ({ products: [], page: 1, pageSize: 12, total: 0, totalPages: 1 }),
      getProductBySlug: async () => null,
      getRecommendationGroups: async () => [],
    };

    const client = new CommerceCatalogClient(repository);

    await expect(client.getCategories()).resolves.toEqual(categories);
  });
});
