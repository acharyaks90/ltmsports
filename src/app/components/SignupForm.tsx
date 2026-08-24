"use client";

import { UserPlus } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";

import { signupAction, type AuthFormState } from "@/app/actions/auth";

const initialState: AuthFormState = { message: "" };

export function SignupForm({ redirectTo }: { redirectTo?: string } = {}) {
  const [state, action, pending] = useActionState(signupAction, initialState);
  return (
    <form action={action} className="mt-6 space-y-4">
      <input type="hidden" name="redirectTo" value={redirectTo ?? ""} />
      <label className="block text-sm font-medium">
        Name
        <input name="name" type="text" required autoComplete="name" className="mt-1 h-12 w-full rounded-md border border-border bg-secondary px-3 outline-none focus:border-primary" />
        {state.errors?.name && <span className="mt-1 block text-xs text-destructive">{state.errors.name[0]}</span>}
      </label>
      <label className="block text-sm font-medium">
        Email
        <input name="email" type="email" required autoComplete="email" className="mt-1 h-12 w-full rounded-md border border-border bg-secondary px-3 outline-none focus:border-primary" />
        {state.errors?.email && <span className="mt-1 block text-xs text-destructive">{state.errors.email[0]}</span>}
      </label>
      <label className="block text-sm font-medium">
        Password
        <input name="password" type="password" required minLength={8} autoComplete="new-password" className="mt-1 h-12 w-full rounded-md border border-border bg-secondary px-3 outline-none focus:border-primary" />
        {state.errors?.password && <span className="mt-1 block text-xs text-destructive">{state.errors.password[0]}</span>}
      </label>
      <label className="block text-sm font-medium">
        Confirm password
        <input name="confirmPassword" type="password" required minLength={8} autoComplete="new-password" className="mt-1 h-12 w-full rounded-md border border-border bg-secondary px-3 outline-none focus:border-primary" />
        {state.errors?.confirmPassword && <span className="mt-1 block text-xs text-destructive">{state.errors.confirmPassword[0]}</span>}
      </label>
      <p aria-live="polite" className="min-h-5 text-sm text-destructive">{state.message}</p>
      <button disabled={pending} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-primary font-semibold text-primary-foreground disabled:opacity-50">
        <UserPlus size={17} /> {pending ? "Creating account…" : "Create account"}
      </button>
      <p className="text-center text-sm text-muted-foreground">
        Already have an account? <Link href={redirectTo ? `/login?redirect=${encodeURIComponent(redirectTo)}` : "/login"} className="font-medium text-primary hover:underline">Sign in</Link>
      </p>
    </form>
  );
}
