import { AdminProductForm } from "@/app/components/AdminProductForm";
import { getCategories } from "@/lib/store/catalog";

export default async function NewAdminProductPage() {
  const categories = await getCategories();
  return <><p className="font-[var(--font-mono)] text-xs uppercase text-primary">Catalog</p><h1 className="font-[var(--font-barlow)] text-5xl font-extrabold uppercase">Add product</h1><AdminProductForm categories={categories} /></>;
}
