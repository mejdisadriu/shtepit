import type { SavedSearchCriteria } from "@/lib/marketplace/saved-search-criteria";
import { parseMarketplaceQuery } from "@/lib/marketplace/text-search";
import type { MarketplaceListQuery } from "@/lib/validation/marketplace";

/** Maps current marketplace URL filters into saved-search form defaults. */
export function prefillSavedSearchFromListQuery(
  query: MarketplaceListQuery,
): Partial<SavedSearchCriteria> {
  const parsed = parseMarketplaceQuery(query.q);
  const locations = [
    query.city,
    query.neighborhood,
    parsed.city,
    parsed.neighborhood,
  ].filter((v, i, arr): v is string => Boolean(v) && arr.indexOf(v) === i);

  const propertyTypes = query.propertyType
    ? [query.propertyType]
    : parsed.propertyType
      ? [parsed.propertyType]
      : [];

  return {
    desiredTransactionType: query.transactionType ?? parsed.transactionType ?? null,
    budgetMin:
      query.minPrice !== undefined
        ? String(query.minPrice)
        : parsed.minPrice !== undefined
          ? String(parsed.minPrice)
          : null,
    budgetMax:
      query.maxPrice !== undefined
        ? String(query.maxPrice)
        : parsed.maxPrice !== undefined
          ? String(parsed.maxPrice)
          : null,
    budgetCurrency: "EUR",
    propertyTypes,
    bedroomsMin: query.bedroomsMin ?? parsed.bedroomsMin ?? null,
    bedroomsMax: null,
    preferredLocations: locations,
    requirements: query.q.trim() || null,
  };
}
