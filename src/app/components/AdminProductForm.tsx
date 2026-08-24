"use client";

import { Save } from "lucide-react";
import { useActionState } from "react";

import { saveProductAction, type AdminProductState } from "@/app/actions/admin";
import type { CategoryDto } from "@/lib/store/types";

interface ProductFormValue {
  id?: string;
  slug?: string;
  categoryId?: string;
  name?: string;
  brand?: string;
  description?: string;
  price?: number;
  originalPrice?: number | null;
  rating?: number;
  reviewCount?: number;
  imageUrl?: string;
  active?: boolean;
}

const initialState: AdminProductState = { message: "" };

export function AdminProductForm({ product, categories }: { product?: ProductFormValue; categories: CategoryDto[] }) {
  const [state, action, pending] = useActionState(saveProductAction, initialState);
  const inputClass = "mt-1 h-11 w-full rounded-md border border-border bg-secondary px-3 outline-none focus:border-primary";
  const error = (name: string) => state.errors?.[name]?.[0];

  return (
    <form action={action} className="mt-8 grid gap-5 rounded-lg border border-border bg-card p-5 sm:grid-cols-2 sm:p-7">
      {product?.id ? <input type="hidden" name="id" value={product.id} /> : null}
      <label className="text-sm font-medium">Name<input name="name" required defaultValue={product?.name} className={inputClass} />{error("name") ? <span className="text-xs text-destructive">{error("name")}</span> : null}</label>
      <label className="text-sm font-medium">Brand<input name="brand" required defaultValue={product?.brand} className={inputClass} />{error("brand") ? <span className="text-xs text-destructive">{error("brand")}</span> : null}</label>
      <label className="text-sm font-medium">URL slug<input name="slug" required defaultValue={product?.slug} className={inputClass} />{error("slug") ? <span className="text-xs text-destructive">{error("slug")}</span> : null}</label>
      <label className="text-sm font-medium">Category<select name="categoryId" required defaultValue={product?.categoryId ?? ""} className={inputClass}><option value="" disabled>Select category</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
      <label className="text-sm font-medium">Price (₹)<input name="price" type="number" min="1" step="0.01" required defaultValue={product ? product.price! / 100 : undefined} className={inputClass} /></label>
      <label className="text-sm font-medium">Original price (₹)<input name="originalPrice" type="number" min="1" step="0.01" defaultValue={product?.originalPrice ? product.originalPrice / 100 : ""} className={inputClass} /></label>
      <label className="text-sm font-medium">Rating<input name="rating" type="number" min="0" max="5" step="0.1" required defaultValue={product ? product.rating! / 10 : 0} className={inputClass} /></label>
      <label className="text-sm font-medium">Review count<input name="reviewCount" type="number" min="0" required defaultValue={product?.reviewCount ?? 0} className={inputClass} /></label>
      <label className="text-sm font-medium sm:col-span-2">Image URL<input name="imageUrl" type="url" required defaultValue={product?.imageUrl} className={inputClass} /></label>
      <label className="text-sm font-medium sm:col-span-2">Description<textarea name="description" required rows={5} defaultValue={product?.description} className="mt-1 w-full rounded-md border border-border bg-secondary p-3 outline-none focus:border-primary" /></label>
      {!product?.id ? <><label className="text-sm font-medium">Initial SKU<input name="sku" required className={inputClass} /></label><label className="text-sm font-medium">Initial stock<input name="stock" type="number" min="0" required defaultValue={0} className={inputClass} /></label></> : <><input type="hidden" name="sku" value="EXISTING" /><input type="hidden" name="stock" value="0" /></>}
      <label className="flex items-center gap-2 text-sm sm:col-span-2"><input name="active" type="checkbox" defaultChecked={product?.active ?? true} className="h-4 w-4 accent-primary" /> Active on storefront</label>
      <div className="sm:col-span-2"><p aria-live="polite" className="mb-3 text-sm text-destructive">{state.message}</p><button disabled={pending} className="flex min-h-12 items-center gap-2 rounded-md bg-primary px-5 font-semibold text-primary-foreground disabled:opacity-50"><Save size={17} /> {pending ? "Saving…" : "Save product"}</button></div>
    </form>
  );
}
