// Only allow same-origin relative paths as post-auth redirect targets, to prevent open redirects.
export function sanitizeRedirectPath(value: string | null | undefined, fallback = "/account") {
  if (!value) return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}
