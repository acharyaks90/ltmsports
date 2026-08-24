import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AdminLoginForm } from "@/app/components/AdminLoginForm";
import { getAdminSession } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "Admin Sign In" };
export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  if (await getAdminSession()) redirect("/admin");
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
      <section className="w-full max-w-md rounded-lg border border-border bg-card p-6 sm:p-8">
        <span className="flex h-10 w-10 items-center justify-center rounded-md bg-primary font-bold text-primary-foreground">LS</span>
        <p className="mt-6 font-[var(--font-mono)] text-xs uppercase text-primary">Operations</p>
        <h1 className="font-[var(--font-barlow)] text-4xl font-extrabold uppercase">Admin access</h1>
        <p className="mt-2 text-sm text-muted-foreground">This area manages the anonymous storefront catalog. Customer accounts are not enabled.</p>
        <AdminLoginForm />
      </section>
    </main>
  );
}
