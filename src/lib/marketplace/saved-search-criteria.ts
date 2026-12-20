/**
 * Saved search criteria — aligned with CRM client requirements / matching engine.
 */
import type { TransactionType } from "@/lib/properties/domain";

export type SavedSearchCriteria = {
  desiredTransactionType: TransactionType | null;
  budgetMin: string | null;
  budgetMax: string | null;
  budgetCurrency: string;
  propertyTypes: string[];
  bedroomsMin: number | null;
  bedroomsMax: number | null;
  preferredLocations: string[];
  requirements: string | null;
  drawArea?: string | null;
  centerLat?: number | null;
  centerLng?: number | null;
  radiusKm?: number | null;
};

export const EMPTY_SAVED_SEARCH_CRITERIA: SavedSearchCriteria = {
  desiredTransactionType: null,
  budgetMin: null,
  budgetMax: null,
  budgetCurrency: "EUR",
  propertyTypes: [],
  bedroomsMin: null,
  bedroomsMax: null,
  preferredLocations: [],
  requirements: null,
};
