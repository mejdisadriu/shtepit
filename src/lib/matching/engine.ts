/**
 * Hybrid matching engine — pure, deterministic, no I/O.
 *
 * Used by the matching service and unit tests. Never calls an LLM.
 */
import type { TransactionType } from "@/lib/properties/domain";

export const MATCH_ALGORITHM_VERSION = "hybrid-v1";

export type CriterionStatus = "pass" | "partial" | "fail" | "unknown";

export type MatchCriterion = {
  key: string;
  label: string;
  hard: boolean;
  weight: number;
  status: CriterionStatus;
  detail: string;
};

export type MatchExplanation = {
  version: string;
  score: number;
  hardPass: boolean;
  strengths: string[];
  mismatches: string[];
  unknowns: string[];
  criteria: MatchCriterion[];
  semantic: {
    status: "not_configured" | "pending" | "ready" | "skipped";
    score: number | null;
    note: string;
  };
};

export type ClientMatchProfile = {
  id: string;
  stage: string;
  desiredTransactionType: TransactionType | null;
  budgetMin: number | null;
  budgetMax: number | null;
  budgetCurrency: string;
  propertyTypes: string[];
  bedroomsMin: number | null;
  bedroomsMax: number | null;
  preferredLocations: string[];
  requirements: string | null;
};

export type PropertyMatchProfile = {
  id: string;
  title: string | null;
  status: string;
  transactionType: TransactionType;
  price: number | null;
  currency: string;
  propertyType: string | null;
  bedrooms: number | null;
  city: string | null;
  neighborhood: string | null;
  addressLine1: string | null;
  parking: string | null;
  furnished: boolean;
  amenities: string[];
  sizeSqm: number | null;
  description: string | null;
};

export type MatchResult = MatchExplanation & {
  clientId: string;
  propertyId: string;
};

export const CRITERION_WEIGHTS: Record<string, number> = {
  transaction_type: 12,
  property_type: 14,
  price: 18,
  bedrooms: 14,
  location: 14,
  parking: 6,
  furnished: 6,
  amenities: 8,
  size: 8,
  neighborhood: 5,
  requirements_overlap: 5,
};

function normalizeText(value: string): string {
  return value.trim().toLowerCase();
}

function parseNumber(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

function locationHaystack(property: PropertyMatchProfile): string {
  return [property.title, property.neighborhood, property.addressLine1, property.city]
    .filter(Boolean)
    .map((s) => normalizeText(s!))
    .join(" ");
}

function requirementsText(client: ClientMatchProfile): string {
  return normalizeText(client.requirements ?? "");
}

function evaluateTransaction(client: ClientMatchProfile, property: PropertyMatchProfile): MatchCriterion {
  const label = "Transaction type";
  if (!client.desiredTransactionType) {
    return {
      key: "transaction_type",
      label,
      hard: true,
      weight: CRITERION_WEIGHTS.transaction_type!,
      status: "unknown",
      detail: "Client has not specified sale vs rent.",
    };
  }
  if (client.desiredTransactionType === property.transactionType) {
    return {
      key: "transaction_type",
      label,
      hard: true,
      weight: CRITERION_WEIGHTS.transaction_type!,
      status: "pass",
      detail: `Both are ${property.transactionType}.`,
    };
  }
  return {
    key: "transaction_type",
    label,
    hard: true,
    weight: CRITERION_WEIGHTS.transaction_type!,
    status: "fail",
    detail: `Client wants ${client.desiredTransactionType}, listing is ${property.transactionType}.`,
  };
}

function evaluatePropertyType(client: ClientMatchProfile, property: PropertyMatchProfile): MatchCriterion {
  const label = "Property type";
  if (client.propertyTypes.length === 0) {
    return {
      key: "property_type",
      label,
      hard: true,
      weight: CRITERION_WEIGHTS.property_type!,
      status: "unknown",
      detail: "Client has not selected property types.",
    };
  }
  if (!property.propertyType) {
    return {
      key: "property_type",
      label,
      hard: true,
      weight: CRITERION_WEIGHTS.property_type!,
      status: "unknown",
      detail: "Listing has no property type set.",
    };
  }
  if (client.propertyTypes.includes(property.propertyType)) {
    return {
      key: "property_type",
      label,
      hard: true,
      weight: CRITERION_WEIGHTS.property_type!,
      status: "pass",
      detail: `${property.propertyType} is on the client's list.`,
    };
  }
  return {
    key: "property_type",
    label,
    hard: true,
    weight: CRITERION_WEIGHTS.property_type!,
    status: "fail",
    detail: `${property.propertyType} is not among the client's types.`,
  };
}

function evaluatePrice(client: ClientMatchProfile, property: PropertyMatchProfile): MatchCriterion {
  const label = "Price";
  const min = client.budgetMin;
  const max = client.budgetMax;
  if (min === null && max === null) {
    return {
      key: "price",
      label,
      hard: true,
      weight: CRITERION_WEIGHTS.price!,
      status: "unknown",
      detail: "Client budget is not recorded.",
    };
  }
  if (property.price === null) {
    return {
      key: "price",
      label,
      hard: true,
      weight: CRITERION_WEIGHTS.price!,
      status: "unknown",
      detail: "Listing has no price.",
    };
  }
  const price = property.price;
  if (max !== null && price > max) {
    return {
      key: "price",
      label,
      hard: true,
      weight: CRITERION_WEIGHTS.price!,
      status: "fail",
      detail: `Price exceeds maximum budget (${max}).`,
    };
  }
  if (min !== null && price < min) {
    return {
      key: "price",
      label,
      hard: true,
      weight: CRITERION_WEIGHTS.price!,
      status: "fail",
      detail: `Price is below minimum budget (${min}).`,
    };
  }
  return {
    key: "price",
    label,
    hard: true,
    weight: CRITERION_WEIGHTS.price!,
    status: "pass",
    detail: "Price fits the client's budget.",
  };
}

function evaluateBedrooms(client: ClientMatchProfile, property: PropertyMatchProfile): MatchCriterion {
  const label = "Bedrooms";
  if (client.bedroomsMin === null && client.bedroomsMax === null) {
    return {
      key: "bedrooms",
      label,
      hard: true,
      weight: CRITERION_WEIGHTS.bedrooms!,
      status: "unknown",
      detail: "Client bedroom requirement is not recorded.",
    };
  }
  if (property.bedrooms === null) {
    return {
      key: "bedrooms",
      label,
      hard: true,
      weight: CRITERION_WEIGHTS.bedrooms!,
      status: "unknown",
      detail: "Listing bedroom count is not recorded.",
    };
  }
  const n = property.bedrooms;
  if (client.bedroomsMin !== null && n < client.bedroomsMin) {
    return {
      key: "bedrooms",
      label,
      hard: true,
      weight: CRITERION_WEIGHTS.bedrooms!,
      status: "fail",
      detail: `Listing has ${n}, client needs at least ${client.bedroomsMin}.`,
    };
  }
  if (client.bedroomsMax !== null && n > client.bedroomsMax) {
    return {
      key: "bedrooms",
      label,
      hard: true,
      weight: CRITERION_WEIGHTS.bedrooms!,
      status: "fail",
      detail: `Listing has ${n}, client wants at most ${client.bedroomsMax}.`,
    };
  }
  return {
    key: "bedrooms",
    label,
    hard: true,
    weight: CRITERION_WEIGHTS.bedrooms!,
    status: "pass",
    detail: "Bedroom count fits.",
  };
}

function evaluateLocation(client: ClientMatchProfile, property: PropertyMatchProfile): MatchCriterion {
  const label = "Location";
  if (client.preferredLocations.length === 0) {
    return {
      key: "location",
      label,
      hard: true,
      weight: CRITERION_WEIGHTS.location!,
      status: "unknown",
      detail: "Client has no preferred locations.",
    };
  }
  const hay = locationHaystack(property);
  if (!hay) {
    return {
      key: "location",
      label,
      hard: true,
      weight: CRITERION_WEIGHTS.location!,
      status: "unknown",
      detail: "Listing location is incomplete.",
    };
  }
  const hit = client.preferredLocations.some((loc) => hay.includes(normalizeText(loc)));
  if (hit) {
    return {
      key: "location",
      label,
      hard: true,
      weight: CRITERION_WEIGHTS.location!,
      status: "pass",
      detail: "Location matches a preferred area.",
    };
  }
  return {
    key: "location",
    label,
    hard: true,
    weight: CRITERION_WEIGHTS.location!,
    status: "fail",
    detail: "Location does not match any preferred area.",
  };
}

function evaluateParking(client: ClientMatchProfile, property: PropertyMatchProfile): MatchCriterion {
  const label = "Parking";
  const req = requirementsText(client);
  const wants = /\bparking\b|\bgarage\b/.test(req);
  if (!wants) {
    return {
      key: "parking",
      label,
      hard: false,
      weight: CRITERION_WEIGHTS.parking!,
      status: "unknown",
      detail: "Client has not mentioned parking.",
    };
  }
  if (property.parking && property.parking.trim().length > 0) {
    return {
      key: "parking",
      label,
      hard: false,
      weight: CRITERION_WEIGHTS.parking!,
      status: "pass",
      detail: "Parking is available.",
    };
  }
  return {
    key: "parking",
    label,
    hard: false,
    weight: CRITERION_WEIGHTS.parking!,
    status: "fail",
    detail: "Client asked for parking but none is listed.",
  };
}

function evaluateFurnished(client: ClientMatchProfile, property: PropertyMatchProfile): MatchCriterion {
  const label = "Furnished";
  const req = requirementsText(client);
  const wantsFurnished = /\bfurnished\b/.test(req) && !/\bunfurnished\b/.test(req);
  const wantsUnfurnished = /\bunfurnished\b/.test(req);
  if (!wantsFurnished && !wantsUnfurnished) {
    return {
      key: "furnished",
      label,
      hard: false,
      weight: CRITERION_WEIGHTS.furnished!,
      status: "unknown",
      detail: "Client has not specified furnished preference.",
    };
  }
  if (wantsFurnished) {
    return property.furnished
      ? {
          key: "furnished",
          label,
          hard: false,
          weight: CRITERION_WEIGHTS.furnished!,
          status: "pass",
          detail: "Listing is furnished as requested.",
        }
      : {
          key: "furnished",
          label,
          hard: false,
          weight: CRITERION_WEIGHTS.furnished!,
          status: "fail",
          detail: "Client wants furnished; listing is not furnished.",
        };
  }
  return !property.furnished
    ? {
        key: "furnished",
        label,
        hard: false,
        weight: CRITERION_WEIGHTS.furnished!,
        status: "pass",
        detail: "Listing is unfurnished as requested.",
      }
    : {
        key: "furnished",
        label,
        hard: false,
        weight: CRITERION_WEIGHTS.furnished!,
        status: "fail",
        detail: "Client wants unfurnished; listing is furnished.",
      };
}

function evaluateAmenities(client: ClientMatchProfile, property: PropertyMatchProfile): MatchCriterion {
  const label = "Amenities";
  const req = requirementsText(client);
  const mentioned = [
    "elevator",
    "balcony",
    "terrace",
    "garden",
    "pool",
    "garage",
    "air conditioning",
    "air_conditioning",
    "heating",
  ].filter((token) => req.includes(token.replace("_", " ")) || req.includes(token));
  if (mentioned.length === 0) {
    return {
      key: "amenities",
      label,
      hard: false,
      weight: CRITERION_WEIGHTS.amenities!,
      status: "unknown",
      detail: "No amenity preferences detected in requirements text.",
    };
  }
  const propAmenities = property.amenities.map((a) => normalizeText(a));
  const missing = mentioned.filter((m) => {
    const norm = m.replace(" ", "_").replace("air conditioning", "air_conditioning");
    return !propAmenities.some((a) => a.includes(norm) || a.includes(m));
  });
  if (missing.length === 0) {
    return {
      key: "amenities",
      label,
      hard: false,
      weight: CRITERION_WEIGHTS.amenities!,
      status: "pass",
      detail: "Requested amenities appear on the listing.",
    };
  }
  if (missing.length < mentioned.length) {
    return {
      key: "amenities",
      label,
      hard: false,
      weight: CRITERION_WEIGHTS.amenities!,
      status: "partial",
      detail: `Some amenities missing: ${missing.join(", ")}.`,
    };
  }
  return {
    key: "amenities",
    label,
    hard: false,
    weight: CRITERION_WEIGHTS.amenities!,
    status: "fail",
    detail: `Amenities missing: ${missing.join(", ")}.`,
  };
}

function parsePreferredSize(req: string): number | null {
  const match = req.match(/(\d+)\s*(?:m2|m²|sqm|square\s*meters?)/i);
  if (!match) return null;
  return Number(match[1]);
}

function evaluateSize(client: ClientMatchProfile, property: PropertyMatchProfile): MatchCriterion {
  const label = "Size";
  const preferred = parsePreferredSize(requirementsText(client));
  if (preferred === null) {
    return {
      key: "size",
      label,
      hard: false,
      weight: CRITERION_WEIGHTS.size!,
      status: "unknown",
      detail: "No size preference recorded.",
    };
  }
  if (property.sizeSqm === null) {
    return {
      key: "size",
      label,
      hard: false,
      weight: CRITERION_WEIGHTS.size!,
      status: "unknown",
      detail: "Listing size is not recorded.",
    };
  }
  const ratio = property.sizeSqm / preferred;
  if (ratio >= 0.85 && ratio <= 1.15) {
    return {
      key: "size",
      label,
      hard: false,
      weight: CRITERION_WEIGHTS.size!,
      status: "pass",
      detail: "Size is within preferred range.",
    };
  }
  if (ratio >= 0.7 && ratio < 0.85) {
    return {
      key: "size",
      label,
      hard: false,
      weight: CRITERION_WEIGHTS.size!,
      status: "partial",
      detail: "Size is slightly below preferred size.",
    };
  }
  if (ratio > 1.15) {
    return {
      key: "size",
      label,
      hard: false,
      weight: CRITERION_WEIGHTS.size!,
      status: "partial",
      detail: "Size is larger than the stated preference.",
    };
  }
  return {
    key: "size",
    label,
    hard: false,
    weight: CRITERION_WEIGHTS.size!,
    status: "fail",
    detail: "Size is well below preferred size.",
  };
}

function evaluateNeighborhood(client: ClientMatchProfile, property: PropertyMatchProfile): MatchCriterion {
  const label = "Neighborhood";
  if (client.preferredLocations.length === 0 || !property.neighborhood) {
    return {
      key: "neighborhood",
      label,
      hard: false,
      weight: CRITERION_WEIGHTS.neighborhood!,
      status: "unknown",
      detail: "Neighborhood preference is not explicit.",
    };
  }
  const hit = client.preferredLocations.some(
    (loc) =>
      normalizeText(property.neighborhood!).includes(normalizeText(loc)) ||
      normalizeText(loc).includes(normalizeText(property.neighborhood!)),
  );
  return hit
    ? {
        key: "neighborhood",
        label,
        hard: false,
        weight: CRITERION_WEIGHTS.neighborhood!,
        status: "pass",
        detail: "Neighborhood aligns with preferences.",
      }
    : {
        key: "neighborhood",
        label,
        hard: false,
        weight: CRITERION_WEIGHTS.neighborhood!,
        status: "partial",
        detail: "Neighborhood is not a clear preference match.",
      };
}

const STOP_WORDS = new Set(["the", "and", "with", "for", "near", "a", "an", "to", "in"]);

function tokenize(text: string): string[] {
  return text
    .split(/[^a-z0-9]+/i)
    .map((t) => t.toLowerCase())
    .filter((t) => t.length > 2 && !STOP_WORDS.has(t));
}

function evaluateRequirementsOverlap(
  client: ClientMatchProfile,
  property: PropertyMatchProfile,
): MatchCriterion {
  const label = "Requirements";
  const req = requirementsText(client);
  const desc = normalizeText(property.description ?? "");
  if (!req) {
    return {
      key: "requirements_overlap",
      label,
      hard: false,
      weight: CRITERION_WEIGHTS.requirements_overlap!,
      status: "unknown",
      detail: "Client requirements text is empty.",
    };
  }
  if (!desc) {
    return {
      key: "requirements_overlap",
      label,
      hard: false,
      weight: CRITERION_WEIGHTS.requirements_overlap!,
      status: "unknown",
      detail: "Listing description is empty.",
    };
  }
  const reqTokens = new Set(tokenize(req));
  const descTokens = tokenize(desc);
  if (reqTokens.size === 0) {
    return {
      key: "requirements_overlap",
      label,
      hard: false,
      weight: CRITERION_WEIGHTS.requirements_overlap!,
      status: "unknown",
      detail: "Nothing to compare in requirements.",
    };
  }
  let overlap = 0;
  for (const token of descTokens) {
    if (reqTokens.has(token)) overlap += 1;
  }
  const ratio = overlap / reqTokens.size;
  if (ratio >= 0.25) {
    return {
      key: "requirements_overlap",
      label,
      hard: false,
      weight: CRITERION_WEIGHTS.requirements_overlap!,
      status: "pass",
      detail: "Description reflects several requirement themes.",
    };
  }
  if (ratio >= 0.1) {
    return {
      key: "requirements_overlap",
      label,
      hard: false,
      weight: CRITERION_WEIGHTS.requirements_overlap!,
      status: "partial",
      detail: "Some requirement themes appear in the description.",
    };
  }
  return {
    key: "requirements_overlap",
    label,
    hard: false,
    weight: CRITERION_WEIGHTS.requirements_overlap!,
    status: "fail",
    detail: "Description does not reflect stated requirements.",
  };
}

function multiplier(status: CriterionStatus): number {
  switch (status) {
    case "pass":
      return 1;
    case "partial":
      return 0.5;
    case "fail":
      return 0;
    default:
      return 0;
  }
}

function buildSummaryLists(criteria: MatchCriterion[]) {
  const strengths: string[] = [];
  const mismatches: string[] = [];
  const unknowns: string[] = [];

  for (const c of criteria) {
    const line = `${c.label}${c.status === "pass" ? " ✓" : ""}`;
    if (c.status === "pass") strengths.push(line);
    else if (c.status === "unknown") unknowns.push(`${c.label} — unknown (${c.detail})`);
    else if (c.status === "partial" || c.status === "fail") mismatches.push(`${c.label}: ${c.detail}`);
  }

  return { strengths, mismatches, unknowns };
}

/** Computes a match between one client and one property. Pure & deterministic. */
export function computeMatch(
  client: ClientMatchProfile,
  property: PropertyMatchProfile,
): MatchResult {
  const criteria: MatchCriterion[] = [
    evaluateTransaction(client, property),
    evaluatePropertyType(client, property),
    evaluatePrice(client, property),
    evaluateBedrooms(client, property),
    evaluateLocation(client, property),
    evaluateParking(client, property),
    evaluateFurnished(client, property),
    evaluateAmenities(client, property),
    evaluateSize(client, property),
    evaluateNeighborhood(client, property),
    evaluateRequirementsOverlap(client, property),
  ];

  const hardFail = criteria.some((c) => c.hard && c.status === "fail");
  const { strengths, mismatches, unknowns } = buildSummaryLists(criteria);

  const semantic = {
    status: "not_configured" as const,
    score: null as number | null,
    note: "Semantic embeddings are not configured. Rule-based score only.",
  };

  if (hardFail) {
    return {
      clientId: client.id,
      propertyId: property.id,
      version: MATCH_ALGORITHM_VERSION,
      score: 0,
      hardPass: false,
      strengths,
      mismatches,
      unknowns,
      criteria,
      semantic,
    };
  }

  const scored = criteria.filter((c) => c.status !== "unknown");
  const totalWeight = scored.reduce((sum, c) => sum + c.weight, 0);
  const earned = scored.reduce((sum, c) => sum + c.weight * multiplier(c.status), 0);
  const score = totalWeight === 0 ? 0 : Math.round((earned / totalWeight) * 100);

  return {
    clientId: client.id,
    propertyId: property.id,
    version: MATCH_ALGORITHM_VERSION,
    score,
    hardPass: true,
    strengths,
    mismatches,
    unknowns,
    criteria,
    semantic,
  };
}

/** Text prepared for a future embedding pipeline (deterministic normalization). */
export function buildMatchSearchText(parts: (string | null | undefined)[]): string {
  return parts
    .filter(Boolean)
    .map((p) => normalizeText(p!))
    .join(" | ");
}

export function clientProfileFromRow(row: {
  id: string;
  stage: string;
  desiredTransactionType?: string | null;
  budgetMin: string | null;
  budgetMax: string | null;
  budgetCurrency: string;
  propertyTypes: string[];
  bedroomsMin: number | null;
  bedroomsMax: number | null;
  preferredLocations: string[];
  requirements: string | null;
}): ClientMatchProfile {
  return {
    id: row.id,
    stage: row.stage,
    desiredTransactionType:
      row.desiredTransactionType === "sale" || row.desiredTransactionType === "rent"
        ? row.desiredTransactionType
        : null,
    budgetMin: parseNumber(row.budgetMin),
    budgetMax: parseNumber(row.budgetMax),
    budgetCurrency: row.budgetCurrency,
    propertyTypes: row.propertyTypes ?? [],
    bedroomsMin: row.bedroomsMin,
    bedroomsMax: row.bedroomsMax,
    preferredLocations: row.preferredLocations ?? [],
    requirements: row.requirements,
  };
}

/** Maps anonymous saved-search criteria to the same profile shape as CRM clients. */
export function clientProfileFromSavedSearch(
  savedSearchId: string,
  criteria: {
    desiredTransactionType?: string | null;
    budgetMin?: string | null;
    budgetMax?: string | null;
    budgetCurrency?: string;
    propertyTypes?: string[];
    bedroomsMin?: number | null;
    bedroomsMax?: number | null;
    preferredLocations?: string[];
    requirements?: string | null;
  },
): ClientMatchProfile {
  return clientProfileFromRow({
    id: savedSearchId,
    stage: "new",
    desiredTransactionType: criteria.desiredTransactionType,
    budgetMin: criteria.budgetMin ?? null,
    budgetMax: criteria.budgetMax ?? null,
    budgetCurrency: criteria.budgetCurrency ?? "EUR",
    propertyTypes: criteria.propertyTypes ?? [],
    bedroomsMin: criteria.bedroomsMin ?? null,
    bedroomsMax: criteria.bedroomsMax ?? null,
    preferredLocations: criteria.preferredLocations ?? [],
    requirements: criteria.requirements ?? null,
  });
}

export function propertyProfileFromRow(row: {
  id: string;
  title?: string | null;
  status: string;
  transactionType: string;
  price: string | null;
  currency: string;
  propertyType: string | null;
  bedrooms: number | null;
  city: string | null;
  neighborhood: string | null;
  addressLine1: string | null;
  parking: string | null;
  furnished: boolean;
  amenities: string[];
  sizeSqm: string | null;
  description: string | null;
}): PropertyMatchProfile {
  return {
    id: row.id,
    title: row.title ?? null,
    status: row.status,
    transactionType: row.transactionType === "rent" ? "rent" : "sale",
    price: parseNumber(row.price),
    currency: row.currency,
    propertyType: row.propertyType,
    bedrooms: row.bedrooms,
    city: row.city,
    neighborhood: row.neighborhood,
    addressLine1: row.addressLine1,
    parking: row.parking,
    furnished: row.furnished,
    amenities: row.amenities ?? [],
    sizeSqm: parseNumber(row.sizeSqm),
    description: row.description,
  };
}

export const CLIENT_MATCH_STAGES = new Set([
  "new",
  "contacted",
  "qualified",
  "active",
  "viewing",
  "offer",
]);

export const PROPERTY_MATCH_STATUSES = new Set(["draft", "active", "reserved"]);

export function isClientEligibleForMatching(stage: string): boolean {
  return CLIENT_MATCH_STAGES.has(stage);
}

export function isPropertyEligibleForMatching(status: string): boolean {
  return PROPERTY_MATCH_STATUSES.has(status);
}
