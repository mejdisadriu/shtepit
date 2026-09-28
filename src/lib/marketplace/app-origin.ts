/**
 * Public app origin for marketplace links (WhatsApp messages, share URLs).
 * Safe to import from Client Components — does not use server-only env.
 */
export function getMarketplaceAppOrigin(): string {
  const fromPublic = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (fromPublic) return fromPublic.replace(/\/$/, "");

  if (typeof window !== "undefined") {
    return window.location.origin;
  }

  return "http://localhost:3000";
}
