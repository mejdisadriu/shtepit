import type { PublicListingSummary } from "@/lib/marketplace/queries";
import type { PropertySearchState } from "@/lib/marketplace/ai-search/schema";
import type { Amenity } from "@/lib/properties/domain";

function listingHasAmenity(item: PublicListingSummary, amenity: Amenity): boolean {
  return item.amenities.includes(amenity);
}

export function listingHasParking(item: PublicListingSummary): boolean {
  if (item.parking?.trim()) return true;
  return listingHasAmenity(item, "garage");
}

export function matchesHardRequirements(
  item: PublicListingSummary,
  state: PropertySearchState,
): boolean {
  if (state.furnished === true && !item.furnished) return false;
  if (state.furnished === false && item.furnished) return false;

  if (state.requireParking && !listingHasParking(item)) return false;

  for (const amenity of state.requiredAmenities ?? []) {
    if (!listingHasAmenity(item, amenity)) {
      if (amenity === "garage" && listingHasParking(item)) continue;
      return false;
    }
  }

  if (state.minSizeSqm !== undefined) {
    const sqm = Number(item.sizeSqm);
    if (Number.isFinite(sqm) && sqm < state.minSizeSqm) return false;
  }

  if (state.bedroomsMax !== undefined && item.bedrooms !== null) {
    if (item.bedrooms > state.bedroomsMax) return false;
  }

  return true;
}

export function scoreListing(item: PublicListingSummary, state: PropertySearchState): number {
  let score = 0;
  const price = Number(item.price);

  if (state.maxPrice !== undefined && Number.isFinite(price)) {
    if (price <= state.maxPrice) score += 20;
    const headroom = state.maxPrice - price;
    score += Math.min(10, Math.max(0, headroom / state.maxPrice) * 10);
  }

  if (state.bedroomsMin !== undefined && item.bedrooms !== null) {
    if (item.bedrooms >= state.bedroomsMin) score += 12;
    if (item.bedrooms === state.bedroomsMin) score += 4;
  }

  if (state.city && item.city?.toLowerCase().includes(state.city.toLowerCase().slice(0, 4))) {
    score += 8;
  }

  if (
    state.neighborhood &&
    item.neighborhood?.toLowerCase().includes(state.neighborhood.toLowerCase().slice(0, 4))
  ) {
    score += 10;
  }

  if (state.transactionType && item.transactionType === state.transactionType) {
    score += 6;
  }

  if (state.propertyType && item.propertyType === state.propertyType) {
    score += 6;
  }

  return score;
}
