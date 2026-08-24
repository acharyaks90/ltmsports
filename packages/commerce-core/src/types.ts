export interface CategoryDto {
  id: string;
  name: string;
  slug: string;
  description: string;
}

export interface VariantDto {
  id: string;
  sku: string;
  size: string;
  color: string;
  stock: number;
}

export interface ProductDto {
  id: string;
  slug: string;
  name: string;
  brand: string;
  description: string;
  price: number;
  originalPrice: number | null;
  rating: number;
  reviewCount: number;
  imageUrl: string;
  category: CategoryDto;
  stock: number;
  variants?: VariantDto[];
  tag?: string | null;
  tagColor?: string | null;
}

export interface CatalogFilters {
  search?: string;
  category?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  sort?: 'featured' | 'price-asc' | 'price-desc' | 'rating' | 'name';
  page?: number;
  pageSize?: number;
}

export interface RecommendationGroupDto {
  id: string;
  strategy: 'content' | 'collaborative' | 'hybrid';
  title: string;
  subtitle: string;
  signal: string;
  helpText: string;
  products: (ProductDto & { tag?: string | null; tagColor?: string | null })[];
}

export interface CartItemDto {
  id: string;
  quantity: number;
  unitPrice: number;
  variant: VariantDto;
  product: ProductDto;
}

export interface CartDto {
  id: string;
  items: CartItemDto[];
  itemCount: number;
  subtotal: number;
  couponCode: string | null;
  discount: number;
  total: number;
}
