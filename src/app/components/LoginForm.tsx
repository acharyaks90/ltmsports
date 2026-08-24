"use client";

import { LogIn } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";

import { loginAction, type AuthFormState } from "@/app/actions/auth";

const initialState: AuthFormState = { message: "" };

export function LoginForm({ redirectTo }: { redirectTo?: string } = {}) {
  const [state, action, pending] = useActionState(loginAction, initialState);
  return (
    <form action={action} className="mt-6 space-y-4">
      <input type="hidden" name="redirectTo" value={redirectTo ?? ""} />
      <label className="block text-sm font-medium">
        Email
        <input name="email" type="email" required autoComplete="email" className="mt-1 h-12 w-full rounded-md border border-border bg-secondary px-3 outline-none focus:border-primary" />
      </label>
      <label className="block text-sm font-medium">
        Password
        <input name="password" type="password" required autoComplete="current-password" className="mt-1 h-12 w-full rounded-md border border-border bg-secondary px-3 outline-none focus:border-primary" />
      </label>
      <p aria-live="polite" className="min-h-5 text-sm text-destructive">{state.message}</p>
      <button disabled={pending} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-primary font-semibold text-primary-foreground disabled:opacity-50">
        <LogIn size={17} /> {pending ? "Signing in…" : "Sign in"}
      </button>
      <p className="text-center text-sm text-muted-foreground">
        No account? <Link href={redirectTo ? `/signup?redirect=${encodeURIComponent(redirectTo)}` : "/signup"} className="font-medium text-primary hover:underline">Create one</Link>
      </p>
    </form>
  );
}
