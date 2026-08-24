import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LoginForm } from "@/app/components/LoginForm";
import { OAuthButtons } from "@/app/components/OAuthButtons";
import { getCurrentUser } from "@/lib/auth/session";
import { sanitizeRedirectPath } from "@/lib/auth/redirect";

export const metadata: Metadata = { title: "Sign In" };
export const dynamic = "force-dynamic";

const ERROR_MESSAGES: Record<string, string> = {
  oauth_unavailable: "That sign-in method isn't configured yet.",
  oauth_denied: "Sign-in was cancelled.",
  oauth_state_mismatch: "Your sign-in session expired. Please try again.",
  oauth_no_verified_email: "We couldn't get a verified email from that provider.",
  oauth_failed: "Something went wrong signing you in. Please try again.",
  unsupported_provider: "That sign-in method isn't supported.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; redirect?: string }> }) {
  if (await getCurrentUser()) redirect("/account");
  const { error, redirect: redirectParam } = await searchParams;
  const redirectTo = redirectParam ? sanitizeRedirectPath(redirectParam) : undefined;

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
      <section className="w-full max-w-md rounded-lg border border-border bg-card p-6 sm:p-8">
        <span className="flex h-10 w-10 items-center justify-center rounded-md bg-primary font-bold text-primary-foreground">LS</span>
        <p className="mt-6 font-[var(--font-mono)] text-xs uppercase text-primary">Welcome back</p>
        <h1 className="font-[var(--font-barlow)] text-4xl font-extrabold uppercase">Sign in</h1>
        {error && <p className="mt-3 text-sm text-destructive">{ERROR_MESSAGES[error] ?? "Something went wrong. Please try again."}</p>}
        <div className="mt-6">
          <OAuthButtons redirectTo={redirectTo} />
        </div>
        <div className="my-6 flex items-center gap-3 text-xs uppercase text-muted-foreground">
          <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
        </div>
        <LoginForm redirectTo={redirectTo} />
      </section>
    </main>
  );
}
