"use client";

import { LockKeyhole } from "lucide-react";
import { useActionState } from "react";

import { adminLoginAction, type AdminLoginState } from "@/app/actions/admin";

const initialState: AdminLoginState = { message: "" };

export function AdminLoginForm() {
  const [state, action, pending] = useActionState(adminLoginAction, initialState);
  return (
    <form action={action} className="mt-6 space-y-4">
      <label className="block text-sm font-medium">Admin password<input name="password" type="password" required autoComplete="current-password" className="mt-1 h-12 w-full rounded-md border border-border bg-secondary px-3 outline-none focus:border-primary" /></label>
      <p aria-live="polite" className="min-h-5 text-sm text-destructive">{state.message}</p>
      <button disabled={pending} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-primary font-semibold text-primary-foreground disabled:opacity-50"><LockKeyhole size={17} /> {pending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
