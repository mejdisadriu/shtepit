/**
 * Routes reachable without signing in (marketplace-first product).
 * Shared by middleware and tests.
 */

const PUBLIC_EXACT = new Set([
  "/",
  "/sign-in",
  "/sign-up",
  "/verify-email",
  "/forgot-password",
  "/reset-password",
  "/agency",
]);

const PUBLIC_PREFIXES = [
  "/marketplace",
  "/owner/",
  "/share/",
  "/invitations/",
  "/api/auth",
  "/api/marketplace",
  "/api/health",
  "/_next",
  "/favicon.ico",
] as const;

/** First URL segment reserved for product routes — not organization slugs. */
export const RESERVED_ROOT_SEGMENTS = new Set([
  "api",
  "marketplace",
  "sign-in",
  "sign-up",
  "verify-email",
  "forgot-password",
  "reset-password",
  "organizations",
  "invitations",
  "owner",
  "share",
  "agency",
  "overview",
]);

export function isPublicPath(pathname: string): boolean {
  if (PUBLIC_EXACT.has(pathname)) return true;
  return PUBLIC_PREFIXES.some(
    (prefix) => pathname === prefix.replace(/\/$/, "") || pathname.startsWith(prefix),
  );
}

/** Agency CRM / dashboard under `/{orgSlug}` (and onboarding). */
export function isProtectedAgencyPath(pathname: string): boolean {
  if (pathname.startsWith("/organizations")) return true;

  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) return false;

  const root = segments[0]!;
  if (RESERVED_ROOT_SEGMENTS.has(root)) return false;

  return true;
}

export function hasAuthSessionCookie(cookieHeader: string | null | undefined): boolean {
  if (!cookieHeader) return false;
  return cookieHeader.includes("nexa.session_token=");
}
