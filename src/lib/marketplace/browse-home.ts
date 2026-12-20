import type { MarketplaceListQuery } from "@/lib/validation/marketplace";

/** True when the browse page is still in “homepage” mode (editorial rails above full results). */
export function isMarketplaceBrowseHome(query: MarketplaceListQuery): boolean {
  return (
    query.page === 1 &&
    !query.q.trim() &&
    !query.drawArea?.trim() &&
    query.centerLat === undefined &&
    query.centerLng === undefined &&
    query.radiusKm === undefined &&
    !query.neighborhood?.trim() &&
    query.minPrice === undefined &&
    query.maxPrice === undefined &&
    query.bedroomsMin === undefined &&
    query.bathroomsMin === undefined &&
    query.minSizeSqm === undefined &&
    query.maxSizeSqm === undefined &&
    query.furnished === undefined &&
    !query.amenities?.length &&
    !query.agencySlug
  );
}