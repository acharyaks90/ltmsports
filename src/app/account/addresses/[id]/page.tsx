import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { AddressForm } from "@/app/components/AddressForm";
import { StoreHeader } from "@/app/components/StoreHeader";
import { getCurrentUser } from "@/lib/auth/session";
import { getAddressForUser } from "@/lib/store/addresses";

export const metadata: Metadata = { title: "Edit Address" };
export const dynamic = "force-dynamic";

export default async function EditAddressPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const address = await getAddressForUser((await params).id, user.id);
  if (!address) notFound();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <StoreHeader />
      <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <Link href="/account/addresses" className="text-sm font-medium text-muted-foreground hover:text-foreground">← Back to addresses</Link>
        <h1 className="mt-4 font-[var(--font-barlow)] text-4xl font-extrabold uppercase">Edit address</h1>
        <AddressForm address={address} />
      </main>
    </div>
  );
}
