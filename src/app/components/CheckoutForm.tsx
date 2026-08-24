"use client";

import { ArrowRight, CreditCard, Loader2, ShieldCheck } from "lucide-react";
import { useActionState, useEffect, useRef, useState } from "react";

import { checkoutAction, type CheckoutDetails, type CheckoutState } from "@/app/actions/checkout";
import { formatPrice } from "@/lib/store/format";
import type { RazorpayOrder } from "@/lib/payments/razorpay";

const initialState: CheckoutState = { message: "" };

interface SavedAddress {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  postalCode: string;
}

function Field({ name, label, type = "text", autoComplete, required = true, error, defaultValue }: { name: string; label: string; type?: string; autoComplete?: string; required?: boolean; error?: string[]; defaultValue?: string }) {
  const errorId = `${name}-error`;
  return (
    <label className="block text-sm font-medium">
      {label}
      <input name={name} type={type} required={required} autoComplete={autoComplete} defaultValue={defaultValue} aria-invalid={Boolean(error)} aria-describedby={error ? errorId : undefined} className="mt-1 h-12 w-full rounded-md border border-border bg-secondary px-3 outline-none focus:border-primary" />
      {error ? <span id={errorId} className="mt-1 block text-xs text-destructive">{error[0]}</span> : null}
    </label>
  );
}

function RazorpayPaymentPanel({
  checkout,
  razorpay,
  formAction,
  pending,
  message,
  onBack,
}: {
  checkout: CheckoutDetails;
  razorpay: RazorpayOrder;
  formAction: (formData: FormData) => void;
  pending: boolean;
  message: string;
  onBack: () => void;
}) {
  return (
    <form action={formAction} className="space-y-5 rounded-lg border border-border bg-card p-5 sm:p-7">
      <input type="hidden" name="phase" value="payment" />
      <input type="hidden" name="razorpayOrderId" value={razorpay.id} />
      {Object.entries(checkout).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <div className="flex items-center gap-2">
        <CreditCard className="text-primary" size={22} />
        <h2 className="font-[var(--font-barlow)] text-2xl font-bold uppercase">Razorpay payment</h2>
        <span className="ml-auto rounded-full border border-border px-2 py-0.5 text-[10px] font-semibold uppercase text-muted-foreground">Test mode</span>
      </div>
      <dl className="rounded-md border border-border bg-secondary/50 p-4 text-sm">
        <div className="flex justify-between"><dt className="text-muted-foreground">Razorpay order</dt><dd className="font-mono text-xs">{razorpay.id}</dd></div>
        <div className="mt-2 flex justify-between border-t border-border pt-2 text-base font-semibold"><dt>Amount payable</dt><dd>{formatPrice(razorpay.amount)}</dd></div>
      </dl>
      <p className="text-xs text-muted-foreground">This is a simulated Razorpay checkout for demo purposes — no real payment is processed and no card details are collected.</p>
      <p aria-live="polite" className="text-sm text-destructive">{message}</p>
      <button type="submit" disabled={pending} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-primary px-5 font-semibold text-primary-foreground disabled:opacity-50">
        {pending ? (
          <>
            <Loader2 size={16} className="animate-spin" /> Processing payment…
          </>
        ) : (
          <>
            <ShieldCheck size={16} /> Pay {formatPrice(razorpay.amount)} with Razorpay
          </>
        )}
      </button>
      <button type="button" onClick={onBack} disabled={pending} className="w-full text-center text-xs font-medium text-muted-foreground hover:text-foreground disabled:opacity-50">
        Change details
      </button>
    </form>
  );
}

export function CheckoutForm({ addresses = [], user }: { addresses?: SavedAddress[]; user: { name: string; email: string } }) {
  const [state, formAction, pending] = useActionState(checkoutAction, initialState);
  // Addresses are sorted default-first, so a returning customer's saved address is preselected.
  const [selectedId, setSelectedId] = useState<string>(() => addresses[0]?.id ?? "");
  const [showDetails, setShowDetails] = useState(false);
  const lastRazorpayId = useRef<string | undefined>(undefined);
  const selected = addresses.find((address) => address.id === selectedId);

  useEffect(() => {
    if (state.razorpay?.id !== lastRazorpayId.current) {
      lastRazorpayId.current = state.razorpay?.id;
      setShowDetails(false);
    }
  }, [state.razorpay?.id]);

  if (state.stage === "payment" && state.checkout && state.razorpay && !showDetails) {
    return (
      <RazorpayPaymentPanel
        checkout={state.checkout}
        razorpay={state.razorpay}
        formAction={formAction}
        pending={pending}
        message={state.message}
        onBack={() => setShowDetails(true)}
      />
    );
  }

  return (
    <form action={formAction} className="space-y-5 rounded-lg border border-border bg-card p-5 sm:p-7">
      <input type="hidden" name="phase" value="details" />
      {addresses.length > 0 && (
        <div>
          <h2 className="font-[var(--font-barlow)] text-2xl font-bold uppercase">Saved addresses</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => setSelectedId("")} className={`h-9 rounded-md border px-3 text-xs font-semibold ${selectedId === "" ? "border-primary text-primary" : "border-border text-muted-foreground hover:bg-secondary"}`}>
              Enter new address
            </button>
            {addresses.map((address) => (
              <button
                key={address.id}
                type="button"
                onClick={() => setSelectedId(address.id)}
                className={`h-9 rounded-md border px-3 text-xs font-semibold ${selectedId === address.id ? "border-primary text-primary" : "border-border text-muted-foreground hover:bg-secondary"}`}
              >
                {address.label || `${address.city} address`}
              </button>
            ))}
          </div>
        </div>
      )}
      <div>
        <h2 className="font-[var(--font-barlow)] text-2xl font-bold uppercase">Contact details</h2>
        <div key={`contact-${selectedId}`} className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field name="guestName" label="Full name" autoComplete="name" error={state.errors?.guestName} defaultValue={selected?.fullName ?? user.name} />
          <Field name="guestEmail" label="Email" type="email" autoComplete="email" error={state.errors?.guestEmail} defaultValue={user.email} />
          <Field name="guestPhone" label="Phone" type="tel" autoComplete="tel" error={state.errors?.guestPhone} defaultValue={selected?.phone} />
        </div>
      </div>
      <div className="border-t border-border pt-5">
        <h2 className="font-[var(--font-barlow)] text-2xl font-bold uppercase">Delivery address</h2>
        <div key={`address-${selectedId}`} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><Field name="addressLine1" label="Address line 1" autoComplete="address-line1" error={state.errors?.addressLine1} defaultValue={selected?.addressLine1} /></div>
          <div className="sm:col-span-2"><Field name="addressLine2" label="Address line 2 (optional)" autoComplete="address-line2" required={false} error={state.errors?.addressLine2} defaultValue={selected?.addressLine2} /></div>
          <Field name="city" label="City" autoComplete="address-level2" error={state.errors?.city} defaultValue={selected?.city} />
          <Field name="state" label="State" autoComplete="address-level1" error={state.errors?.state} defaultValue={selected?.state} />
          <Field name="postalCode" label="PIN code" autoComplete="postal-code" error={state.errors?.postalCode} defaultValue={selected?.postalCode} />
        </div>
      </div>
      <p aria-live="polite" className="text-sm text-destructive">{state.message}</p>
      <button type="submit" disabled={pending} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-primary px-5 font-semibold text-primary-foreground disabled:opacity-50">{pending ? "Reviewing order…" : "Continue to payment"} <ArrowRight size={16} /></button>
      <p className="text-center text-xs text-muted-foreground">Payment is processed via Razorpay (test mode) in this demo.</p>
    </form>
  );
}
