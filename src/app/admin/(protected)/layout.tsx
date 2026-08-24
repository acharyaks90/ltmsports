import { Boxes, LayoutDashboard, LogOut, Store } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { adminLogoutAction } from "@/app/actions/admin";
import { getAdminSession } from "@/lib/admin/auth";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!(await getAdminSession())) redirect("/admin/login");
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center gap-3 px-4 py-2 sm:px-6">
          <Link href="/admin" className="font-[var(--font-barlow)] text-xl font-bold uppercase">LTM Admin</Link>
          <nav className="ml-auto flex items-center gap-1" aria-label="Admin navigation">
            <Link href="/admin" className="flex h-10 items-center gap-2 rounded-md px-3 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground"><LayoutDashboard size={16} /> Dashboard</Link>
            <Link href="/admin/products" className="flex h-10 items-center gap-2 rounded-md px-3 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground"><Boxes size={16} /> Products</Link>
            <Link href="/" className="flex h-10 w-10 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary" aria-label="View storefront"><Store size={17} /></Link>
            <form action={adminLogoutAction}><button className="flex h-10 w-10 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary" aria-label="Sign out"><LogOut size={17} /></button></form>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
