"use client";

import { Save } from "lucide-react";
import { useActionState } from "react";

import { saveAddressAction, type AddressState } from "@/app/actions/addresses";

interface AddressFormValue {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  postalCode: string;
  isDefault: boolean;
}

const initialState: AddressState = { message: "" };

export function AddressForm({ address }: { address?: AddressFormValue }) {
  const [state, action, pending] = useActionState(saveAddressAction, initialState);
  const inputClass = "mt-1 h-12 w-full rounded-md border border-border bg-secondary px-3 outline-none focus:border-primary";
  const error = (name: string) => state.errors?.[name]?.[0];

  return (
    <form action={action} className="mt-6 grid gap-4 rounded-lg border border-border bg-card p-5 sm:grid-cols-2 sm:p-7">
      {address?.id ? <input type="hidden" name="id" value={address.id} /> : null}
      <label className="text-sm font-medium sm:col-span-2">
        Label (optional)
        <input name="label" placeholder="Home, Office…" defaultValue={address?.label} className={inputClass} />
      </label>
      <label className="text-sm font-medium">
        Full name
        <input name="fullName" required autoComplete="name" defaultValue={address?.fullName} className={inputClass} />
        {error("fullName") ? <span className="mt-1 block text-xs text-destructive">{error("fullName")}</span> : null}
      </label>
      <label className="text-sm font-medium">
        Phone
        <input name="phone" type="tel" required autoComplete="tel" defaultValue={address?.phone} className={inputClass} />
        {error("phone") ? <span className="mt-1 block text-xs text-destructive">{error("phone")}</span> : null}
      </label>
      <label className="text-sm font-medium sm:col-span-2">
        Address line 1
        <input name="addressLine1" required autoComplete="address-line1" defaultValue={address?.addressLine1} className={inputClass} />
        {error("addressLine1") ? <span className="mt-1 block text-xs text-destructive">{error("addressLine1")}</span> : null}
      </label>
      <label className="text-sm font-medium sm:col-span-2">
        Address line 2 (optional)
        <input name="addressLine2" autoComplete="address-line2" defaultValue={address?.addressLine2} className={inputClass} />
      </label>
      <label className="text-sm font-medium">
        City
        <input name="city" required autoComplete="address-level2" defaultValue={address?.city} className={inputClass} />
        {error("city") ? <span className="mt-1 block text-xs text-destructive">{error("city")}</span> : null}
      </label>
      <label className="text-sm font-medium">
        State
        <input name="state" required autoComplete="address-level1" defaultValue={address?.state} className={inputClass} />
        {error("state") ? <span className="mt-1 block text-xs text-destructive">{error("state")}</span> : null}
      </label>
      <label className="text-sm font-medium">
        PIN code
        <input name="postalCode" required autoComplete="postal-code" defaultValue={address?.postalCode} className={inputClass} />
        {error("postalCode") ? <span className="mt-1 block text-xs text-destructive">{error("postalCode")}</span> : null}
      </label>
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input name="isDefault" type="checkbox" defaultChecked={address?.isDefault ?? false} className="h-4 w-4 accent-primary" /> Set as default address
      </label>
      <div className="sm:col-span-2">
        <p aria-live="polite" className="mb-3 text-sm text-destructive">{state.message}</p>
        <button disabled={pending} className="flex min-h-12 items-center gap-2 rounded-md bg-primary px-5 font-semibold text-primary-foreground disabled:opacity-50">
          <Save size={17} /> {pending ? "Saving…" : "Save address"}
        </button>
      </div>
    </form>
  );
}
