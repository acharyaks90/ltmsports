import { Boxes, PackageCheck, TriangleAlert } from "lucide-react";
import Link from "next/link";

import { getAdminDashboard } from "@/lib/admin/products";

export default async function AdminDashboardPage() {
  const dashboard = await getAdminDashboard();
  const stats = [
    { label: "Catalog products", value: dashboard.productCount, icon: Boxes },
    { label: "Guest orders", value: dashboard.orderCount, icon: PackageCheck },
    { label: "Low-stock variants", value: dashboard.lowStockCount, icon: TriangleAlert },
  ];
  return (
    <>
      <p className="font-[var(--font-mono)] text-xs uppercase text-primary">Store operations</p>
      <h1 className="font-[var(--font-barlow)] text-5xl font-extrabold uppercase">Dashboard</h1>
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {stats.map((stat) => <article key={stat.label} className="rounded-lg border border-border bg-card p-5"><stat.icon size={20} className="text-primary" /><p className="mt-5 font-[var(--font-barlow)] text-4xl font-bold">{stat.value}</p><p className="text-sm text-muted-foreground">{stat.label}</p></article>)}
      </div>
      <Link href="/admin/products" className="mt-8 inline-flex rounded-md bg-primary px-5 py-3 font-semibold text-primary-foreground">Manage products</Link>
    </>
  );
}
