/**
 * Structured property search intent — maps to marketplace DB fields only.
 * Client-safe subset exported via ai-finder-types.
 */
import { z } from "zod";

import { AMENITIES, PROPERTY_TYPES, TRANSACTION_TYPES } from "@/lib/properties/domain";

export const propertySearchIntentSchema = z.object({
  intent: z.enum(["property_search", "ask_clarification", "noop"]).default("property_search"),
  /** Replace entire search (new topic). */
  reset: z.boolean().optional(),
  transactionType: z.enum(TRANSACTION_TYPES).nullable().optional(),
  propertyType: z.enum(PROPERTY_TYPES).nullable().optional(),
  city: z.string().trim().max(80).nullable().optional(),
  neighborhood: z.string().trim().max(80).nullable().optional(),
  minPrice: z.number().finite().nonnegative().nullable().optional(),
  maxPrice: z.number().finite().nonnegative().nullable().optional(),
  bedroomsMin: z.number().int().min(0).max(20).nullable().optional(),
  bedroomsMax: z.number().int().min(0).max(20).nullable().optional(),
  bathroomsMin: z.number().min(0).max(20).nullable().optional(),
  minSizeSqm: z.number().finite().nonnegative().nullable().optional(),
  maxSizeSqm: z.number().finite().nonnegative().nullable().optional(),
  /** Must be true on listing (unknown = not filtered out). */
  furnished: z.boolean().nullable().optional(),
  /** Required amenities from AMENITIES enum. */
  requiredAmenities: z.array(z.enum(AMENITIES)).max(8).optional(),
  /** Parking required (garage field or garage amenity). */
  requireParking: z.boolean().optional(),
  freeText: z.string().trim().max(120).nullable().optional(),
  sort: z.enum(["relevance", "price", "newest"]).nullable().optional(),
  clarificationQuestion: z.string().trim().max(280).nullable().optional(),
  replyLanguage: z.enum(["sq", "en"]).optional(),
});

export type PropertySearchIntentPatch = z.infer<typeof propertySearchIntentSchema>;

export const propertySearchStateSchema = z.object({
  transactionType: z.enum(TRANSACTION_TYPES).optional(),
  propertyType: z.enum(PROPERTY_TYPES).optional(),
  city: z.string().optional(),
  neighborhood: z.string().optional(),
  minPrice: z.number().optional(),
  maxPrice: z.number().optional(),
  bedroomsMin: z.number().int().optional(),
  bedroomsMax: z.number().int().optional(),
  bathroomsMin: z.number().optional(),
  minSizeSqm: z.number().optional(),
  maxSizeSqm: z.number().optional(),
  furnished: z.boolean().optional(),
  requiredAmenities: z.array(z.enum(AMENITIES)).optional(),
  requireParking: z.boolean().optional(),
  freeText: z.string().optional(),
  sort: z.enum(["relevance", "price", "newest"]).optional(),
  replyLanguage: z.enum(["sq", "en"]).optional(),
});

export type PropertySearchState = z.infer<typeof propertySearchStateSchema>;

export function emptySearchState(): PropertySearchState {
  return {};
}
