/**
 * Routes reachable without signing in (consumer site + auth + marketplace APIs).
 */
const PUBLIC_EXACT = new Set([
  "/",
  "/sign-in",
  "/sign-up",
  "/sign-up/private",
  "/sign-up/agency",
  "/verify-email",
  "/forgot-password",
  "/reset-password",
  "/agency",
  "/favorites",
  "/list-property",
  "/continue",
  "/agencies",
  "/compare",
  "/developments",
  "/exclusive",
  "/guides",
  "/market",
  "/near",
  "/tools",
  "/valuation",
]);

const PUBLIC_PREFIXES = [
  "/listing/",
  "/owner/",
  "/share/",
  "/invitations/",
  "/alerts/",
  "/review/",
  "/agencies/",
  "/guides/",
  "/locations/",
  "/api/auth",
  "/api/marketplace",
  "/api/health",
  "/_next",
  "/favicon.ico",
] as const;

/** First URL segment reserved — not organization slugs. */
export const RESERVED_ROOT_SEGMENTS = new Set([
  "api",
  "listing",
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
  "favorites",
  "alerts",
  "list-property",
  "account",
  "continue",
  "review",
  "admin",
  "agencies",
  "compare",
  "developments",
  "exclusive",
  "guides",
  "locations",
  "market",
  "near",
  "tools",
  "valuation",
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
