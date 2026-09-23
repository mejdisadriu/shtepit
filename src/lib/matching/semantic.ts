/**
 * Semantic similarity layer — prepared for embeddings, not active in hybrid-v1.
 *
 * When an embedding provider is configured, implement `computeSemanticSimilarity`
 * here and blend scores in a future algorithm version.
 */
import type { ClientMatchProfile, PropertyMatchProfile } from "@/lib/matching/engine";
import { buildMatchSearchText } from "@/lib/matching/engine";

export function clientSemanticDocument(client: ClientMatchProfile): string {
  return buildMatchSearchText([
    client.requirements,
    client.preferredLocations.join(" "),
    client.propertyTypes.join(" "),
    client.desiredTransactionType,
  ]);
}

export function propertySemanticDocument(property: PropertyMatchProfile): string {
  return buildMatchSearchText([
    property.description,
    property.city,
    property.neighborhood,
    property.addressLine1,
    property.propertyType,
    property.amenities.join(" "),
  ]);
}

export type SemanticMatchResult = {
  status: "not_configured" | "pending" | "ready" | "skipped";
  score: number | null;
  note: string;
};

/** Stub until embeddings are wired. Deterministic. */
export function computeSemanticSimilarity(
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- future embedding inputs
  _client: ClientMatchProfile,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _property: PropertyMatchProfile,
): SemanticMatchResult {
  return {
    status: "not_configured",
    score: null,
    note: "Semantic embeddings are not configured. Rule-based score only.",
  };
}
