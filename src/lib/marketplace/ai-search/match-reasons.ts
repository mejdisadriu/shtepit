import type { PublicListingSummary } from "@/lib/marketplace/queries";
import type { PropertySearchState } from "@/lib/marketplace/ai-search/schema";
import { formatPropertyPrice } from "@/lib/properties/domain";
import { listingHasParking, matchesHardRequirements } from "@/lib/marketplace/ai-search/rank";

export function buildListingMatchReasons(
  item: PublicListingSummary,
  state: PropertySearchState,
  language: "sq" | "en",
): string[] {
  const reasons: string[] = [];
  if (!matchesHardRequirements(item, state)) return reasons;

  const price = Number(item.price);
  if (state.maxPrice !== undefined && Number.isFinite(price) && price <= state.maxPrice) {
    const formatted = formatPropertyPrice(String(price), item.currency);
    reasons.push(
      language === "sq"
        ? `Çmimi ${formatted ?? price} është brenda buxhetit tënd.`
        : `Price ${formatted ?? price} is within your budget.`,
    );
  }

  if (state.bedroomsMin !== undefined && item.bedrooms !== null && item.bedrooms >= state.bedroomsMin) {
    reasons.push(
      language === "sq"
        ? `${item.bedrooms} dhoma gjumë (kërkuar min. ${state.bedroomsMin}).`
        : `${item.bedrooms} bedrooms (you asked for at least ${state.bedroomsMin}).`,
    );
  }

  if (state.city && item.city?.toLowerCase().includes(state.city.toLowerCase().slice(0, 4))) {
    reasons.push(
      language === "sq" ? `Në ${item.city}.` : `Located in ${item.city}.`,
    );
  }

  if (
    state.neighborhood &&
    item.neighborhood?.toLowerCase().includes(state.neighborhood.toLowerCase().slice(0, 4))
  ) {
    reasons.push(
      language === "sq"
        ? `Lagjja ${item.neighborhood} përputhet me kërkesën.`
        : `Neighborhood ${item.neighborhood} matches your request.`,
    );
  }

  if (state.transactionType && item.transactionType === state.transactionType) {
    reasons.push(
      language === "sq"
        ? item.transactionType === "rent"
          ? "Ofrohet me qira."
          : "Ofrohet për shitje."
        : item.transactionType === "rent"
          ? "Listed for rent."
          : "Listed for sale.",
    );
  }

  if (state.propertyType && item.propertyType === state.propertyType) {
    reasons.push(
      language === "sq"
        ? `Lloji i pronës: ${item.propertyType}.`
        : `Property type: ${item.propertyType}.`,
    );
  }

  if (state.requireParking && listingHasParking(item)) {
    reasons.push(language === "sq" ? "Ka parkim/garazh." : "Includes parking or garage.");
  }

  if (state.furnished === true && item.furnished) {
    reasons.push(language === "sq" ? "E mobiluar." : "Furnished.");
  }

  for (const amenity of state.requiredAmenities ?? []) {
    if (item.amenities.includes(amenity)) {
      reasons.push(
        language === "sq" ? `Ka: ${amenity}.` : `Includes: ${amenity}.`,
      );
    }
  }

  if (state.minSizeSqm !== undefined) {
    const sqm = Number(item.sizeSqm);
    if (Number.isFinite(sqm) && sqm >= state.minSizeSqm) {
      reasons.push(
        language === "sq"
          ? `${sqm} m² (min. ${state.minSizeSqm} m²).`
          : `${sqm} m² (minimum ${state.minSizeSqm} m²).`,
      );
    }
  }

  return reasons.slice(0, 4);
}