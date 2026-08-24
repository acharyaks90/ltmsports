import { notFound } from "next/navigation";

import { AdminProductForm } from "@/app/components/AdminProductForm";
import { getAdminProduct } from "@/lib/admin/products";
import { getCategories } from "@/lib/store/catalog";

export default async function EditAdminProductPage({ params }: { params: Promise<{ id: string }> }) {
  const [product, categories] = await Promise.all([getAdminProduct((await params).id), getCategories()]);
  if (!product) notFound();
  return <><p className="font-[var(--font-mono)] text-xs uppercase text-primary">Catalog</p><h1 className="font-[var(--font-barlow)] text-5xl font-extrabold uppercase">Edit product</h1><AdminProductForm product={product} categories={categories} /></>;
}
