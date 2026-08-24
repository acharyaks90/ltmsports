import { NextResponse, type NextRequest } from "next/server";

import { createUserSession } from "@/lib/auth/session";
import { createUserFromOAuth, findOAuthAccount, findUserByEmail, linkOAuthAccount } from "@/lib/auth/users";
import { exchangeCodeForProfile, getRedirectUri, isOAuthProvider } from "@/lib/auth/oauth";
import { sanitizeRedirectPath } from "@/lib/auth/redirect";
import { linkCartToUser } from "@/lib/store/cart";
import { getOrCreateAnonymousSession } from "@/lib/store/session";

export const dynamic = "force-dynamic";

const STATE_COOKIE_PREFIX = "ltm_oauth_state_";
const VERIFIER_COOKIE_PREFIX = "ltm_oauth_verifier_";
const REDIRECT_COOKIE_PREFIX = "ltm_oauth_redirect_";

function loginError(request: NextRequest, code: string) {
  return NextResponse.redirect(new URL(`/login?error=${code}`, request.url));
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params;
  if (!isOAuthProvider(provider)) return loginError(request, "unsupported_provider");

  const stateCookieName = `${STATE_COOKIE_PREFIX}${provider}`;
  const verifierCookieName = `${VERIFIER_COOKIE_PREFIX}${provider}`;
  const redirectCookieName = `${REDIRECT_COOKIE_PREFIX}${provider}`;
  const expectedState = request.cookies.get(stateCookieName)?.value;
  const codeVerifier = request.cookies.get(verifierCookieName)?.value;
  const redirectTo = sanitizeRedirectPath(request.cookies.get(redirectCookieName)?.value);

  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");

  if (searchParams.get("error")) return loginError(request, "oauth_denied");
  if (!code || !state || !expectedState || !codeVerifier || state !== expectedState) {
    return loginError(request, "oauth_state_mismatch");
  }

  try {
    const profile = await exchangeCodeForProfile(provider, {
      code,
      codeVerifier,
      redirectUri: getRedirectUri(provider, request.url),
    });

    const account = await findOAuthAccount(provider, profile.id);
    let userId: string;

    if (account) {
      userId = account.userId;
    } else if (profile.email && profile.emailVerified) {
      const existingUser = await findUserByEmail(profile.email);
      if (existingUser) {
        await linkOAuthAccount({ userId: existingUser.id, provider, providerAccountId: profile.id });
        userId = existingUser.id;
      } else {
        const user = await createUserFromOAuth({ email: profile.email, name: profile.name, avatarUrl: profile.avatarUrl });
        await linkOAuthAccount({ userId: user.id, provider, providerAccountId: profile.id });
        userId = user.id;
      }
    } else {
      return loginError(request, "oauth_no_verified_email");
    }

    await createUserSession(userId);
    const session = await getOrCreateAnonymousSession();
    await linkCartToUser(session.id, userId);
    const response = NextResponse.redirect(new URL(redirectTo, request.url));
    response.cookies.delete(stateCookieName);
    response.cookies.delete(verifierCookieName);
    response.cookies.delete(redirectCookieName);
    return response;
  } catch {
    return loginError(request, "oauth_failed");
  }
}
