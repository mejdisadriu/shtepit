import { isPropertyType } from "@/lib/crm/domain";
import type { PropertySearchStateClient } from "@/lib/marketplace/ai-finder-types";
import { marketplaceBrowseHref } from "@/lib/routing/site-paths";
import {
  marketplaceListQuerySchema,
  type MarketplaceListQuery,
} from "@/lib/validation/marketplace";

export function marketplaceListHrefFromAiState(
  state: PropertySearchStateClient | undefined,
  fallbackMessage: string,
): string {
  const message = fallbackMessage.trim();
  const locationQ = [state?.neighborhood, state?.city].filter(Boolean).join(", ");

  const query: MarketplaceListQuery = marketplaceListQuerySchema.parse({
    q: locationQ || message || "",
    transactionType: state?.transactionType,
    propertyType: isPropertyType(state?.propertyType) ? state.propertyType : undefined,
    city: state?.city,
    neighborhood: state?.neighborhood,
    minPrice: state?.minPrice,
    maxPrice: state?.maxPrice,
    bedroomsMin: state?.bedroomsMin,
  });

  return marketplaceBrowseHref(query);
}
