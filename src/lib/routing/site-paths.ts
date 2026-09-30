/**
 * Public consumer site URL builders (shtepit.com — no /marketplace prefix).
 */
import { marketplaceQueryString, type MarketplaceListQuery } from "@/lib/validation/marketplace";

export const SITE_HOME = "/";

export function siteListingsHash(): string {
  return "/#listings";
}

export function listingPublicPath(propertyId: string): string {
  return `/listing/${propertyId}`;
}

export function favoritesPath(): string {
  return "/favorites";
}

export function marketplaceBrowseHref(
  query: MarketplaceListQuery,
  overrides?: Partial<MarketplaceListQuery>,
): string {
  const qs = marketplaceQueryString(query, overrides);
  return qs ? `${SITE_HOME}${qs}${siteListingsHash().slice(1)}` : siteListingsHash();
}

/** @deprecated Use marketplaceBrowseHref — kept for incremental migration */
export function legacyMarketplacePath(path: string): string {
  if (path === "/marketplace" || path === "/marketplace/") return SITE_HOME;
  if (path.startsWith("/marketplace/")) {
    const rest = path.slice("/marketplace".length);
    if (rest.match(/^\/[0-9a-f-]{36}$/i)) {
      return listingPublicPath(rest.slice(1));
    }
    return rest || SITE_HOME;
  }
  return path;
}
