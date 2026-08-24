import { Pencil, Plus, Star, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { deleteAddressAction, setDefaultAddressAction } from "@/app/actions/addresses";
import { StoreHeader } from "@/app/components/StoreHeader";
import { getCurrentUser } from "@/lib/auth/session";
import { getAddressesByUserId } from "@/lib/store/addresses";

export const metadata: Metadata = { title: "Saved Addresses" };
export const dynamic = "force-dynamic";

export default async function AddressesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const addresses = await getAddressesByUserId(user.id);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <StoreHeader />
      <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <Link href="/account" className="text-sm font-medium text-muted-foreground hover:text-foreground">← Back to account</Link>
        <div className="mt-4 flex items-center justify-between gap-4">
          <h1 className="font-[var(--font-barlow)] text-4xl font-extrabold uppercase">Saved addresses</h1>
          <Link href="/account/addresses/new" className="flex h-11 items-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground">
            <Plus size={16} /> Add
          </Link>
        </div>

        {addresses.length === 0 ? (
          <p className="mt-6 text-sm text-muted-foreground">You haven&apos;t saved an address yet.</p>
        ) : (
          <ul className="mt-6 space-y-4">
            {addresses.map((address) => (
              <li key={address.id} className="rounded-lg border border-border bg-card p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="flex items-center gap-2 text-sm font-semibold">
                      {address.label || "Address"}
                      {address.isDefault && <span className="flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary"><Star size={11} /> Default</span>}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">{address.fullName} · {address.phone}</p>
                    <address className="mt-2 text-sm not-italic leading-relaxed text-muted-foreground">
                      {address.addressLine1}<br />
                      {address.addressLine2 ? <>{address.addressLine2}<br /></> : null}
                      {address.city}, {address.state} {address.postalCode}
                    </address>
                  </div>
                  <Link href={`/account/addresses/${address.id}`} aria-label="Edit address" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground">
                    <Pencil size={16} />
                  </Link>
                </div>
                <div className="mt-4 flex gap-2">
                  {!address.isDefault && (
                    <form action={setDefaultAddressAction}>
                      <input type="hidden" name="id" value={address.id} />
                      <button className="h-9 rounded-md border border-border px-3 text-xs font-semibold hover:bg-secondary">Set as default</button>
                    </form>
                  )}
                  <form action={deleteAddressAction}>
                    <input type="hidden" name="id" value={address.id} />
                    <button className="flex h-9 items-center gap-1 rounded-md border border-border px-3 text-xs font-semibold text-destructive hover:bg-destructive/10">
                      <Trash2 size={14} /> Delete
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
