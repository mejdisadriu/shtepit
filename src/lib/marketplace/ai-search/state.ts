import type { Amenity } from "@/lib/properties/domain";
import {
  normalizeCityToken,
  normalizeNeighborhoodToken,
} from "@/lib/marketplace/ai-search/locations";
import {
  emptySearchState,
  propertySearchIntentSchema,
  propertySearchStateSchema,
  type PropertySearchIntentPatch,
  type PropertySearchState,
} from "@/lib/marketplace/ai-search/schema";

function mergeAmenities(existing: Amenity[] | undefined, incoming: Amenity[] | undefined): Amenity[] | undefined {
  if (!incoming?.length) return existing;
  const set = new Set<Amenity>(existing ?? []);
  for (const a of incoming) set.add(a);
  return [...set];
}

function setIfDefined<K extends keyof PropertySearchState>(
  state: PropertySearchState,
  key: K,
  value: PropertySearchState[K] | null | undefined,
  clearNull: boolean,
): void {
  if (value === undefined) return;
  if (value === null && clearNull) {
    delete state[key];
    return;
  }
  if (value !== null) {
    state[key] = value;
  }
}

export function applySearchPatch(
  prior: PropertySearchState,
  patch: PropertySearchIntentPatch,
): PropertySearchState {
  const parsed = propertySearchIntentSchema.parse(patch);
  const state: PropertySearchState = parsed.reset ? emptySearchState() : { ...prior };

  setIfDefined(state, "transactionType", parsed.transactionType, true);
  setIfDefined(state, "propertyType", parsed.propertyType, true);

  if (parsed.city !== undefined) {
    const city =
      parsed.city === null ? undefined : normalizeCityToken(parsed.city) ?? parsed.city;
    setIfDefined(state, "city", city, true);
  }

  if (parsed.neighborhood !== undefined) {
    const neighborhood =
      parsed.neighborhood === null
        ? undefined
        : normalizeNeighborhoodToken(parsed.neighborhood) ?? parsed.neighborhood;
    setIfDefined(state, "neighborhood", neighborhood, true);
  }

  setIfDefined(state, "minPrice", parsed.minPrice ?? undefined, true);
  setIfDefined(state, "maxPrice", parsed.maxPrice ?? undefined, true);
  setIfDefined(state, "bedroomsMin", parsed.bedroomsMin ?? undefined, true);
  setIfDefined(state, "bedroomsMax", parsed.bedroomsMax ?? undefined, true);
  setIfDefined(state, "bathroomsMin", parsed.bathroomsMin ?? undefined, true);
  setIfDefined(state, "minSizeSqm", parsed.minSizeSqm ?? undefined, true);
  setIfDefined(state, "maxSizeSqm", parsed.maxSizeSqm ?? undefined, true);
  setIfDefined(state, "furnished", parsed.furnished ?? undefined, true);
  setIfDefined(state, "sort", parsed.sort ?? undefined, true);
  setIfDefined(state, "freeText", parsed.freeText ?? undefined, true);

  if (parsed.requiredAmenities !== undefined) {
    state.requiredAmenities = mergeAmenities(state.requiredAmenities, parsed.requiredAmenities);
  }
  if (parsed.requireParking === true) {
    state.requireParking = true;
  }

  if (parsed.replyLanguage) {
    state.replyLanguage = parsed.replyLanguage;
  }

  return propertySearchStateSchema.parse(state);
}

export function stateHasSearchCriteria(state: PropertySearchState): boolean {
  return Boolean(
    state.transactionType ||
      state.propertyType ||
      state.city ||
      state.neighborhood ||
      state.minPrice !== undefined ||
      state.maxPrice !== undefined ||
      state.bedroomsMin !== undefined ||
      state.freeText,
  );
}
