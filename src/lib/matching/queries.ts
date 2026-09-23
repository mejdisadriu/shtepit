import "server-only";

import { and, desc, eq } from "drizzle-orm";

import { clients, properties, propertyClientMatches, users } from "@/lib/db/schema";
import { withOrgContext } from "@/lib/db/tenant";
import type { MatchExplanation } from "@/lib/matching/engine";

export type MatchListItem = {
  id: string;
  score: number;
  hardPass: boolean;
  algorithmVersion: string;
  explanation: MatchExplanation;
  semanticStatus: string;
  computedAt: Date;
  client: {
    id: string;
    name: string;
    stage: string;
    assignedAgentName: string | null;
  };
  property: {
    id: string;
    title: string;
    status: string;
    city: string | null;
    price: string | null;
    currency: string;
  };
};

function parseScore(value: string): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function mapRow(
  row: {
    match: typeof propertyClientMatches.$inferSelect;
    clientName: string;
    clientStage: string;
    assignedAgentName: string | null;
    propertyTitle: string;
    propertyStatus: string;
    propertyCity: string | null;
    propertyPrice: string | null;
    propertyCurrency: string;
    clientId: string;
    propertyId: string;
  },
): MatchListItem {
  return {
    id: row.match.id,
    score: parseScore(row.match.score),
    hardPass: row.match.hardPass,
    algorithmVersion: row.match.algorithmVersion,
    explanation: row.match.explanation as MatchExplanation,
    semanticStatus: row.match.semanticStatus,
    computedAt: row.match.computedAt,
    client: {
      id: row.clientId,
      name: row.clientName,
      stage: row.clientStage,
      assignedAgentName: row.assignedAgentName,
    },
    property: {
      id: row.propertyId,
      title: row.propertyTitle,
      status: row.propertyStatus,
      city: row.propertyCity,
      price: row.propertyPrice,
      currency: row.propertyCurrency,
    },
  };
}

export async function listTopMatches(
  organizationId: string,
  limit = 50,
): Promise<MatchListItem[]> {
  return withOrgContext(organizationId, async (tx) => {
    const rows = await tx
      .select({
        match: propertyClientMatches,
        clientId: clients.id,
        clientName: clients.name,
        clientStage: clients.stage,
        assignedAgentName: users.name,
        propertyId: properties.id,
        propertyTitle: properties.title,
        propertyStatus: properties.status,
        propertyCity: properties.city,
        propertyPrice: properties.price,
        propertyCurrency: properties.currency,
      })
      .from(propertyClientMatches)
      .innerJoin(clients, eq(propertyClientMatches.clientId, clients.id))
      .innerJoin(properties, eq(propertyClientMatches.propertyId, properties.id))
      .leftJoin(users, eq(clients.assignedAgentId, users.id))
      .where(eq(propertyClientMatches.organizationId, organizationId))
      .orderBy(desc(propertyClientMatches.score), desc(propertyClientMatches.computedAt))
      .limit(limit);

    return rows.map(mapRow);
  });
}

export async function listMatchesForProperty(
  organizationId: string,
  propertyId: string,
  limit = 20,
): Promise<MatchListItem[]> {
  return withOrgContext(organizationId, async (tx) => {
    const rows = await tx
      .select({
        match: propertyClientMatches,
        clientId: clients.id,
        clientName: clients.name,
        clientStage: clients.stage,
        assignedAgentName: users.name,
        propertyId: properties.id,
        propertyTitle: properties.title,
        propertyStatus: properties.status,
        propertyCity: properties.city,
        propertyPrice: properties.price,
        propertyCurrency: properties.currency,
      })
      .from(propertyClientMatches)
      .innerJoin(clients, eq(propertyClientMatches.clientId, clients.id))
      .innerJoin(properties, eq(propertyClientMatches.propertyId, properties.id))
      .leftJoin(users, eq(clients.assignedAgentId, users.id))
      .where(
        and(
          eq(propertyClientMatches.organizationId, organizationId),
          eq(propertyClientMatches.propertyId, propertyId),
        ),
      )
      .orderBy(desc(propertyClientMatches.score))
      .limit(limit);

    return rows.map(mapRow);
  });
}

export async function listMatchesForClient(
  organizationId: string,
  clientId: string,
  limit = 20,
): Promise<MatchListItem[]> {
  return withOrgContext(organizationId, async (tx) => {
    const rows = await tx
      .select({
        match: propertyClientMatches,
        clientId: clients.id,
        clientName: clients.name,
        clientStage: clients.stage,
        assignedAgentName: users.name,
        propertyId: properties.id,
        propertyTitle: properties.title,
        propertyStatus: properties.status,
        propertyCity: properties.city,
        propertyPrice: properties.price,
        propertyCurrency: properties.currency,
      })
      .from(propertyClientMatches)
      .innerJoin(clients, eq(propertyClientMatches.clientId, clients.id))
      .innerJoin(properties, eq(propertyClientMatches.propertyId, properties.id))
      .leftJoin(users, eq(clients.assignedAgentId, users.id))
      .where(
        and(
          eq(propertyClientMatches.organizationId, organizationId),
          eq(propertyClientMatches.clientId, clientId),
        ),
      )
      .orderBy(desc(propertyClientMatches.score))
      .limit(limit);

    return rows.map(mapRow);
  });
}

export async function countMatches(organizationId: string): Promise<number> {
  return withOrgContext(organizationId, async (tx) => {
    const rows = await tx
      .select({ id: propertyClientMatches.id })
      .from(propertyClientMatches)
      .where(eq(propertyClientMatches.organizationId, organizationId));
    return rows.length;
  });
}
