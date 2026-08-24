import { ExternalLink, Plus } from "lucide-react";
import Link from "next/link";

import { getAdminProducts } from "@/lib/admin/products";
import { formatPrice } from "@/lib/store/format";

export default async function AdminProductsPage() {
  const products = await getAdminProducts();
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="font-[var(--font-mono)] text-xs uppercase text-primary">Catalog</p><h1 className="font-[var(--font-barlow)] text-5xl font-extrabold uppercase">Products</h1></div>
        <Link href="/admin/products/new" className="flex min-h-11 items-center gap-2 rounded-md bg-primary px-4 font-semibold text-primary-foreground"><Plus size={17} /> Add product</Link>
      </div>
      <div className="mt-8 overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[760px] border-collapse text-left text-sm">
          <thead className="bg-secondary text-xs uppercase text-muted-foreground"><tr><th className="p-3">Product</th><th className="p-3">Category</th><th className="p-3">Price</th><th className="p-3">Stock</th><th className="p-3">Status</th><th className="p-3"><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>{products.map((product) => <tr key={product.id} className="border-t border-border bg-card"><td className="p-3"><p className="font-semibold">{product.name}</p><p className="text-xs text-muted-foreground">{product.brand}</p></td><td className="p-3 text-muted-foreground">{product.category}</td><td className="p-3">{formatPrice(product.price)}</td><td className="p-3">{Number(product.stock)}</td><td className="p-3"><span className={product.active ? "text-primary" : "text-muted-foreground"}>{product.active ? "Active" : "Inactive"}</span></td><td className="p-3"><div className="flex justify-end gap-2"><Link href={`/products/${product.slug}`} aria-label={`View ${product.name}`} className="flex h-10 w-10 items-center justify-center rounded-md hover:bg-secondary"><ExternalLink size={15} /></Link><Link href={`/admin/products/${product.id}`} className="flex h-10 items-center rounded-md border border-border px-3 hover:border-primary">Edit</Link></div></td></tr>)}</tbody>
        </table>
      </div>
    </>
  );
}
