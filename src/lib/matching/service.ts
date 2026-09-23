import "server-only";

import { and, eq, inArray } from "drizzle-orm";

import { clients, properties, propertyClientMatches } from "@/lib/db/schema";
import { withOrgContext } from "@/lib/db/tenant";
import {
  clientProfileFromRow,
  computeMatch,
  isClientEligibleForMatching,
  isPropertyEligibleForMatching,
  propertyProfileFromRow,
  type MatchExplanation,
} from "@/lib/matching/engine";
import {
  clientSemanticDocument,
  propertySemanticDocument,
} from "@/lib/matching/semantic";

const clientSelect = {
  id: clients.id,
  stage: clients.stage,
  desiredTransactionType: clients.desiredTransactionType,
  budgetMin: clients.budgetMin,
  budgetMax: clients.budgetMax,
  budgetCurrency: clients.budgetCurrency,
  propertyTypes: clients.propertyTypes,
  bedroomsMin: clients.bedroomsMin,
  bedroomsMax: clients.bedroomsMax,
  preferredLocations: clients.preferredLocations,
  requirements: clients.requirements,
};

const propertySelect = {
  id: properties.id,
  title: properties.title,
  status: properties.status,
  transactionType: properties.transactionType,
  price: properties.price,
  currency: properties.currency,
  propertyType: properties.propertyType,
  bedrooms: properties.bedrooms,
  city: properties.city,
  neighborhood: properties.neighborhood,
  addressLine1: properties.addressLine1,
  parking: properties.parking,
  furnished: properties.furnished,
  amenities: properties.amenities,
  sizeSqm: properties.sizeSqm,
  description: properties.description,
};

function explanationPayload(result: ReturnType<typeof computeMatch>): MatchExplanation {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- strip ids from stored JSON
  const { clientId, propertyId, ...rest } = result;
  return rest;
}

async function persistMatch(
  tx: Parameters<Parameters<typeof withOrgContext>[1]>[0],
  organizationId: string,
  result: ReturnType<typeof computeMatch>,
) {
  if (!result.hardPass || result.score <= 0) return;

  const explanation = explanationPayload(result);

  await tx
    .insert(propertyClientMatches)
    .values({
      organizationId,
      propertyId: result.propertyId,
      clientId: result.clientId,
      score: String(result.score),
      hardPass: result.hardPass,
      algorithmVersion: result.version,
      explanation,
      semanticScore: result.semantic.score === null ? null : String(result.semantic.score),
      semanticStatus: result.semantic.status,
      computedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [
        propertyClientMatches.organizationId,
        propertyClientMatches.propertyId,
        propertyClientMatches.clientId,
      ],
      set: {
        score: String(result.score),
        hardPass: result.hardPass,
        algorithmVersion: result.version,
        explanation,
        semanticScore: result.semantic.score === null ? null : String(result.semantic.score),
        semanticStatus: result.semantic.status,
        computedAt: new Date(),
      },
    });
}

export async function regenerateMatchesForProperty(
  organizationId: string,
  propertyId: string,
): Promise<number> {
  return withOrgContext(organizationId, async (tx) => {
    const [propertyRow] = await tx
      .select(propertySelect)
      .from(properties)
      .where(eq(properties.id, propertyId))
      .limit(1);

    if (!propertyRow) return 0;

    const propertyProfile = propertyProfileFromRow(propertyRow);
    const searchText = propertySemanticDocument(propertyProfile);

    await tx
      .update(properties)
      .set({ matchSearchText: searchText || null })
      .where(eq(properties.id, propertyId));

    await tx
      .delete(propertyClientMatches)
      .where(
        and(
          eq(propertyClientMatches.organizationId, organizationId),
          eq(propertyClientMatches.propertyId, propertyId),
        ),
      );

    if (!isPropertyEligibleForMatching(propertyRow.status)) {
      return 0;
    }

    const clientRows = await tx
      .select(clientSelect)
      .from(clients)
      .where(eq(clients.organizationId, organizationId));

    let saved = 0;
    for (const row of clientRows) {
      if (!isClientEligibleForMatching(row.stage)) continue;
      const clientProfile = clientProfileFromRow(row);
      const result = computeMatch(clientProfile, propertyProfile);
      if (result.hardPass && result.score > 0) {
        await persistMatch(tx, organizationId, result);
        saved += 1;
      }
    }

    return saved;
  });
}

export async function regenerateMatchesForClient(
  organizationId: string,
  clientId: string,
): Promise<number> {
  return withOrgContext(organizationId, async (tx) => {
    const [clientRow] = await tx
      .select(clientSelect)
      .from(clients)
      .where(eq(clients.id, clientId))
      .limit(1);

    if (!clientRow) return 0;

    const clientProfile = clientProfileFromRow(clientRow);
    const searchText = clientSemanticDocument(clientProfile);

    await tx
      .update(clients)
      .set({ matchSearchText: searchText || null })
      .where(eq(clients.id, clientId));

    await tx
      .delete(propertyClientMatches)
      .where(
        and(
          eq(propertyClientMatches.organizationId, organizationId),
          eq(propertyClientMatches.clientId, clientId),
        ),
      );

    if (!isClientEligibleForMatching(clientRow.stage)) {
      return 0;
    }

    const propertyRows = await tx
      .select(propertySelect)
      .from(properties)
      .where(eq(properties.organizationId, organizationId));

    let saved = 0;
    for (const row of propertyRows) {
      if (!isPropertyEligibleForMatching(row.status)) continue;
      const propertyProfile = propertyProfileFromRow(row);
      const result = computeMatch(clientProfile, propertyProfile);
      if (result.hardPass && result.score > 0) {
        await persistMatch(tx, organizationId, result);
        saved += 1;
      }
    }

    return saved;
  });
}

/** Recompute match_search_text for all rows (batch jobs / post-migration). */
export async function refreshMatchSearchText(organizationId: string): Promise<void> {
  await withOrgContext(organizationId, async (tx) => {
    const clientRows = await tx
      .select(clientSelect)
      .from(clients)
      .where(eq(clients.organizationId, organizationId));
    for (const row of clientRows) {
      const profile = clientProfileFromRow(row);
      await tx
        .update(clients)
        .set({ matchSearchText: clientSemanticDocument(profile) || null })
        .where(eq(clients.id, row.id));
    }

    const propertyRows = await tx
      .select(propertySelect)
      .from(properties)
      .where(eq(properties.organizationId, organizationId));
    for (const row of propertyRows) {
      const profile = propertyProfileFromRow(row);
      await tx
        .update(properties)
        .set({ matchSearchText: propertySemanticDocument(profile) || null })
        .where(eq(properties.id, row.id));
    }
  });
}

export async function purgeStaleMatchesForClosedClients(organizationId: string): Promise<void> {
  await withOrgContext(organizationId, async (tx) => {
    const closed = await tx
      .select({ id: clients.id })
      .from(clients)
      .where(
        and(
          eq(clients.organizationId, organizationId),
          inArray(clients.stage, ["won", "lost"]),
        ),
      );
    const ids = closed.map((c) => c.id);
    if (ids.length === 0) return;
    await tx
      .delete(propertyClientMatches)
      .where(
        and(
          eq(propertyClientMatches.organizationId, organizationId),
          inArray(propertyClientMatches.clientId, ids),
        ),
      );
  });
}

export async function purgeStaleMatchesForInactiveProperties(organizationId: string): Promise<void> {
  await withOrgContext(organizationId, async (tx) => {
    const inactive = await tx
      .select({ id: properties.id })
      .from(properties)
      .where(
        and(
          eq(properties.organizationId, organizationId),
          inArray(properties.status, ["sold", "rented", "archived"]),
        ),
      );
    const ids = inactive.map((p) => p.id);
    if (ids.length === 0) return;
    await tx
      .delete(propertyClientMatches)
      .where(
        and(
          eq(propertyClientMatches.organizationId, organizationId),
          inArray(propertyClientMatches.propertyId, ids),
        ),
      );
  });
}
