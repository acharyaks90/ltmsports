import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

import { buildAuthorizeUrl, generatePkcePair, getRedirectUri, isOAuthProvider, isProviderConfigured } from "@/lib/auth/oauth";
import { sanitizeRedirectPath } from "@/lib/auth/redirect";

export const dynamic = "force-dynamic";

const STATE_COOKIE_PREFIX = "ltm_oauth_state_";
const VERIFIER_COOKIE_PREFIX = "ltm_oauth_verifier_";
const REDIRECT_COOKIE_PREFIX = "ltm_oauth_redirect_";

export async function GET(request: NextRequest, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params;
  if (!isOAuthProvider(provider) || !isProviderConfigured(provider)) {
    return NextResponse.redirect(new URL("/login?error=oauth_unavailable", request.url));
  }

  const state = randomBytes(16).toString("hex");
  const { codeVerifier, codeChallenge } = generatePkcePair();
  const redirectUri = getRedirectUri(provider, request.url);
  const authorizeUrl = buildAuthorizeUrl(provider, { state, codeChallenge, redirectUri });

  const response = NextResponse.redirect(authorizeUrl);
  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 600,
  };
  response.cookies.set(`${STATE_COOKIE_PREFIX}${provider}`, state, cookieOptions);
  response.cookies.set(`${VERIFIER_COOKIE_PREFIX}${provider}`, codeVerifier, cookieOptions);
  const redirectParam = request.nextUrl.searchParams.get("redirect");
  if (redirectParam) {
    response.cookies.set(`${REDIRECT_COOKIE_PREFIX}${provider}`, sanitizeRedirectPath(redirectParam), cookieOptions);
  }
  return response;
}
