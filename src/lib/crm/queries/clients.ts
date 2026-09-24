import "server-only";

import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  inArray,
  isNull,
  or,
  type SQL,
} from "drizzle-orm";

import {
  CLIENT_STAGES,
  LEAD_STAGES,
  STAGE_LABELS,
  type Stage,
} from "@/lib/crm/domain";
import { alias } from "drizzle-orm/pg-core";

import { clients, users } from "@/lib/db/schema";
import { withOrgContext } from "@/lib/db/tenant";
import type { ClientListQuery } from "@/lib/validation/crm";

export type ClientSummary = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  stage: Stage;
  urgency: string;
  source: string | null;
  assignedAgentId: string | null;
  assignedAgentName: string | null;
  budgetMin: string | null;
  budgetMax: string | null;
  budgetCurrency: string;
  preferredLocations: string[];
  propertyTypes: string[];
  bedroomsMin: number | null;
  bedroomsMax: number | null;
  lastActivityAt: Date;
  updatedAt: Date;
  createdAt: Date;
};

export type PaginatedClients = {
  items: ClientSummary[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

function sortColumn(sort: ClientListQuery["sort"]) {
  switch (sort) {
    case "created_at":
      return clients.createdAt;
    case "last_activity_at":
      return clients.lastActivityAt;
    case "name":
      return clients.name;
    case "stage":
      return clients.stage;
    default:
      return clients.updatedAt;
  }
}

function buildFilters(
  query: ClientListQuery,
  stageScope: readonly Stage[] | null,
  userIdForMe?: string,
): SQL | undefined {
  const parts: SQL[] = [];

  if (stageScope && stageScope.length > 0) {
    parts.push(inArray(clients.stage, [...stageScope]));
  }

  if (query.stages.length > 0) {
    parts.push(inArray(clients.stage, query.stages));
  }

  if (query.source) {
    parts.push(eq(clients.source, query.source));
  }

  if (query.urgency) {
    parts.push(eq(clients.urgency, query.urgency));
  }

  if (query.assigned === "me" && userIdForMe) {
    parts.push(eq(clients.assignedAgentId, userIdForMe));
  } else if (query.assigned === "unassigned") {
    parts.push(isNull(clients.assignedAgentId));
  } else if (query.assignedAgentId) {
    parts.push(eq(clients.assignedAgentId, query.assignedAgentId));
  }

  if (query.q) {
    const term = `%${query.q.replace(/%/g, "")}%`;
    parts.push(
      or(
        ilike(clients.name, term),
        ilike(clients.email, term),
        ilike(clients.phone, term),
      )!,
    );
  }

  return parts.length > 0 ? and(...parts) : undefined;
}

async function listClientsInternal(
  organizationId: string,
  query: ClientListQuery,
  stageScope: readonly Stage[] | null,
  userIdForMe?: string,
): Promise<PaginatedClients> {
  const where = buildFilters(query, stageScope, userIdForMe);
  const orderCol = sortColumn(query.sort);
  const orderFn = query.dir === "asc" ? asc : desc;
  const offset = (query.page - 1) * query.pageSize;

  return withOrgContext(organizationId, async (tx) => {
    const agent = users;

    const base = tx
      .select({
        id: clients.id,
        name: clients.name,
        email: clients.email,
        phone: clients.phone,
        stage: clients.stage,
        urgency: clients.urgency,
        source: clients.source,
        assignedAgentId: clients.assignedAgentId,
        assignedAgentName: agent.name,
        budgetMin: clients.budgetMin,
        budgetMax: clients.budgetMax,
        budgetCurrency: clients.budgetCurrency,
        preferredLocations: clients.preferredLocations,
        propertyTypes: clients.propertyTypes,
        bedroomsMin: clients.bedroomsMin,
        bedroomsMax: clients.bedroomsMax,
        lastActivityAt: clients.lastActivityAt,
        updatedAt: clients.updatedAt,
        createdAt: clients.createdAt,
      })
      .from(clients)
      .leftJoin(agent, eq(clients.assignedAgentId, agent.id));

    const [countRow] = await tx
      .select({ value: count() })
      .from(clients)
      .where(where);

    const rows = await base
      .where(where)
      .orderBy(orderFn(orderCol))
      .limit(query.pageSize)
      .offset(offset);

    const total = countRow?.value ?? 0;

    return {
      items: rows.map((row) => ({
        ...row,
        stage: row.stage as Stage,
      })),
      total,
      page: query.page,
      pageSize: query.pageSize,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    };
  });
}

export function listLeads(
  organizationId: string,
  query: ClientListQuery,
  userIdForMe?: string,
) {
  return listClientsInternal(organizationId, query, LEAD_STAGES, userIdForMe);
}

export function listClients(
  organizationId: string,
  query: ClientListQuery,
  userIdForMe?: string,
) {
  return listClientsInternal(
    organizationId,
    query,
    [...CLIENT_STAGES, "lost"],
    userIdForMe,
  );
}

/** Counts per pipeline stage for the leads board. */
export async function leadStageCounts(
  organizationId: string,
): Promise<Record<Stage, number>> {
  return withOrgContext(organizationId, async (tx) => {
    const rows = await tx
      .select({
        stage: clients.stage,
        value: count(),
      })
      .from(clients)
      .where(inArray(clients.stage, [...LEAD_STAGES]))
      .groupBy(clients.stage);

    const out = Object.fromEntries(
      LEAD_STAGES.map((stage) => [stage, 0]),
    ) as Record<Stage, number>;

    for (const row of rows) {
      out[row.stage as Stage] = row.value;
    }
    return out;
  });
}

export async function getClientById(organizationId: string, clientId: string) {
  const creator = alias(users, "client_creator");
  return withOrgContext(organizationId, async (tx) => {
    const [row] = await tx
      .select({
        client: clients,
        assignedAgentName: users.name,
        createdByName: creator.name,
      })
      .from(clients)
      .leftJoin(users, eq(clients.assignedAgentId, users.id))
      .leftJoin(creator, eq(clients.createdById, creator.id))
      .where(eq(clients.id, clientId))
      .limit(1);

    if (!row) return null;

    return {
      ...row.client,
      assignedAgentName: row.assignedAgentName,
      createdByName: row.createdByName,
    };
  });
}

export async function searchClientsQuick(
  organizationId: string,
  q: string,
  limit = 8,
): Promise<{ id: string; name: string; stage: Stage; email: string | null }[]> {
  if (!q.trim()) return [];

  const term = `%${q.trim().replace(/%/g, "")}%`;

  return withOrgContext(organizationId, async (tx) => {
    const rows = await tx
      .select({
        id: clients.id,
        name: clients.name,
        stage: clients.stage,
        email: clients.email,
      })
      .from(clients)
      .where(
        or(
          ilike(clients.name, term),
          ilike(clients.email, term),
          ilike(clients.phone, term),
        ),
      )
      .orderBy(desc(clients.lastActivityAt))
      .limit(limit);

    return rows.map((r) => ({ ...r, stage: r.stage as Stage }));
  });
}

export function stageLabel(stage: Stage): string {
  return STAGE_LABELS[stage];
}
