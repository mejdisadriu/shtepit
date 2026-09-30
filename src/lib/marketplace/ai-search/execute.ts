import "server-only";

import type { PropertySearchState } from "@/lib/marketplace/ai-search/schema";
import {
  formatListingDisplayTitle,
  formatListingLocationLine,
} from "@/lib/marketplace/listing-presentation";
import {
  searchPublicListings,
  type PublicListingSummary,
} from "@/lib/marketplace/queries";
import type { MarketplaceAiListingCard } from "@/lib/marketplace/ai-finder-types";
import { matchesHardRequirements, scoreListing } from "@/lib/marketplace/ai-search/rank";
import { listingPublicPath } from "@/lib/routing/site-paths";
import { resolveKosovoCity } from "@/lib/geo/kosovo-cities";
import type { MarketplaceListQuery } from "@/lib/validation/marketplace";

export type RankedListing = {
  item: PublicListingSummary;
  score: number;
  card: MarketplaceAiListingCard;
};

function toCard(item: PublicListingSummary): MarketplaceAiListingCard {
  return {
    id: item.id,
    href: listingPublicPath(item.id),
    title: formatListingDisplayTitle(item),
    location: formatListingLocationLine(item),
    price: item.price,
    currency: item.currency,
    transactionType: item.transactionType,
    coverImageUrl: item.coverImageUrl,
    bedrooms: item.bedrooms,
    bathrooms: item.bathrooms,
    sizeSqm: item.sizeSqm,
    furnished: item.furnished,
    amenities: item.amenities,
  };
}

function stateToQuery(state: PropertySearchState, overrides?: Partial<MarketplaceListQuery>): MarketplaceListQuery {
  return {
    q: state.freeText ?? "",
    transactionType: state.transactionType,
    propertyType: state.propertyType,
    city: state.city ? resolveKosovoCity(state.city) ?? undefined : undefined,
    neighborhood: state.neighborhood,
    minPrice: state.minPrice,
    maxPrice: state.maxPrice,
    bedroomsMin: state.bedroomsMin,
    bathroomsMin: state.bathroomsMin,
    sort: state.sort ?? "relevance",
    dir: "desc",
    page: 1,
    pageSize: 24,
    view: "grid",
    ...overrides,
  };
}

export type PropertySearchExecution = {
  listings: RankedListing[];
  total: number;
  relaxed: boolean;
  relaxedMaxPrice?: number;
};

export async function executePropertySearch(
  state: PropertySearchState,
): Promise<PropertySearchExecution> {
  let relaxed = false;
  let relaxedMaxPrice: number | undefined;

  let result = await searchPublicListings(stateToQuery(state));
  let filtered = result.items.filter((item) => matchesHardRequirements(item, state));
  let ranked = filtered
    .map((item) => ({ item, score: scoreListing(item, state), card: toCard(item) }))
    .sort((a, b) => b.score - a.score);

  if (ranked.length === 0 && state.maxPrice !== undefined) {
    relaxedMaxPrice = Math.round(state.maxPrice * 1.12);
    relaxed = true;
    result = await searchPublicListings(
      stateToQuery(state, { maxPrice: relaxedMaxPrice, pageSize: 24 }),
    );
    filtered = result.items.filter((item) => matchesHardRequirements(item, { ...state, maxPrice: relaxedMaxPrice }));
    ranked = filtered
      .map((item) => ({ item, score: scoreListing(item, state), card: toCard(item) }))
      .sort((a, b) => b.score - a.score);
  }

  return {
    listings: ranked.slice(0, 12),
    total: ranked.length,
    relaxed,
    relaxedMaxPrice,
  };
}

/** Test helper */
export function rankListingsForState(
  items: PublicListingSummary[],
  state: PropertySearchState,
): RankedListing[] {
  return items
    .filter((item) => matchesHardRequirements(item, state))
    .map((item) => ({ item, score: scoreListing(item, state), card: toCard(item) }))
    .sort((a, b) => b.score - a.score);
}
