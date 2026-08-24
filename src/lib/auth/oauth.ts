import "server-only";

import { createHash, randomBytes } from "node:crypto";

export type OAuthProvider = "google" | "facebook";

export const OAUTH_PROVIDERS: readonly OAuthProvider[] = ["google", "facebook"];

export function isOAuthProvider(value: string): value is OAuthProvider {
  return (OAUTH_PROVIDERS as readonly string[]).includes(value);
}

interface ProviderConfig {
  authorizationUrl: string;
  tokenUrl: string;
  userInfoUrl: string;
  scope: string;
  clientId: string | undefined;
  clientSecret: string | undefined;
}

function getProviderConfig(provider: OAuthProvider): ProviderConfig {
  if (provider === "google") {
    return {
      authorizationUrl: "https://accounts.google.com/o/oauth2/v2/auth",
      tokenUrl: "https://oauth2.googleapis.com/token",
      userInfoUrl: "https://www.googleapis.com/oauth2/v3/userinfo",
      scope: "openid email profile",
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    };
  }
  return {
    authorizationUrl: "https://www.facebook.com/v19.0/dialog/oauth",
    tokenUrl: "https://graph.facebook.com/v19.0/oauth/access_token",
    userInfoUrl: "https://graph.facebook.com/v19.0/me?fields=id,name,email,picture",
    scope: "email public_profile",
    clientId: process.env.FACEBOOK_CLIENT_ID,
    clientSecret: process.env.FACEBOOK_CLIENT_SECRET,
  };
}

export function isProviderConfigured(provider: OAuthProvider) {
  const config = getProviderConfig(provider);
  return Boolean(config.clientId && config.clientSecret);
}

export function getRedirectUri(provider: OAuthProvider, requestUrl: string) {
  const baseUrl = process.env.APP_URL ?? new URL(requestUrl).origin;
  return `${baseUrl}/api/auth/${provider}/callback`;
}

export function generatePkcePair() {
  const codeVerifier = randomBytes(32).toString("base64url");
  const codeChallenge = createHash("sha256").update(codeVerifier).digest("base64url");
  return { codeVerifier, codeChallenge };
}

export function buildAuthorizeUrl(
  provider: OAuthProvider,
  params: { state: string; codeChallenge: string; redirectUri: string },
) {
  const config = getProviderConfig(provider);
  if (!config.clientId) throw new Error(`${provider} OAuth is not configured.`);

  const url = new URL(config.authorizationUrl);
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("redirect_uri", params.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", config.scope);
  url.searchParams.set("state", params.state);
  url.searchParams.set("code_challenge", params.codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");
  if (provider === "google") {
    url.searchParams.set("access_type", "online");
    url.searchParams.set("prompt", "select_account");
  }
  return url.toString();
}

export interface OAuthProfile {
  id: string;
  email: string | null;
  emailVerified: boolean;
  name: string;
  avatarUrl: string | null;
}

export async function exchangeCodeForProfile(
  provider: OAuthProvider,
  params: { code: string; codeVerifier: string; redirectUri: string },
): Promise<OAuthProfile> {
  const config = getProviderConfig(provider);
  if (!config.clientId || !config.clientSecret) throw new Error(`${provider} OAuth is not configured.`);

  const tokenResponse = await fetch(config.tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      code: params.code,
      code_verifier: params.codeVerifier,
      redirect_uri: params.redirectUri,
      grant_type: "authorization_code",
    }),
  });
  if (!tokenResponse.ok) {
    throw new Error(`Failed to exchange ${provider} authorization code.`);
  }
  const tokenBody = (await tokenResponse.json()) as { access_token?: string };
  if (!tokenBody.access_token) throw new Error(`${provider} did not return an access token.`);

  const profileResponse = await fetch(config.userInfoUrl, {
    headers: { Authorization: `Bearer ${tokenBody.access_token}` },
  });
  if (!profileResponse.ok) {
    throw new Error(`Failed to fetch ${provider} profile.`);
  }

  if (provider === "google") {
    const body = (await profileResponse.json()) as {
      sub: string;
      email?: string;
      email_verified?: boolean;
      name?: string;
      picture?: string;
    };
    return {
      id: body.sub,
      email: body.email ?? null,
      emailVerified: Boolean(body.email_verified),
      name: body.name ?? "Google user",
      avatarUrl: body.picture ?? null,
    };
  }

  const body = (await profileResponse.json()) as {
    id: string;
    email?: string;
    name?: string;
    picture?: { data?: { url?: string } };
  };
  return {
    id: body.id,
    email: body.email ?? null,
    emailVerified: Boolean(body.email),
    name: body.name ?? "Facebook user",
    avatarUrl: body.picture?.data?.url ?? null,
  };
}
