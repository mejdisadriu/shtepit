import "server-only";

import { and, asc, desc, eq, gte, lte, ne, sql } from "drizzle-orm";

import {
  canFilterViewingsByAnyAgent,
  canReadViewings,
} from "@/lib/viewings/authorization";
import { isActiveViewingStatus, parseViewingStatus } from "@/lib/viewings/domain";
import type { Role } from "@/lib/authz/roles";
import { clients, properties, users, viewings } from "@/lib/db/schema";
import { withOrgContext } from "@/lib/db/tenant";
import type { ViewingInterval } from "@/lib/viewings/conflicts";

export type ViewingListItem = {
  id: string;
  clientId: string;
  clientName: string;
  propertyId: string;
  propertyTitle: string;
  assignedAgentId: string;
  assignedAgentName: string | null;
  startsAt: Date;
  durationMinutes: number;
  status: ReturnType<typeof parseViewingStatus>;
  notes: string | null;
};

function viewingSelect() {
  return {
    id: viewings.id,
    clientId: viewings.clientId,
    clientName: clients.name,
    propertyId: viewings.propertyId,
    propertyTitle: properties.title,
    assignedAgentId: viewings.assignedAgentId,
    assignedAgentName: users.name,
    startsAt: viewings.startsAt,
    durationMinutes: viewings.durationMinutes,
    status: viewings.status,
    notes: viewings.notes,
  };
}

function mapRow(row: {
  id: string;
  clientId: string;
  clientName: string;
  propertyId: string;
  propertyTitle: string;
  assignedAgentId: string;
  assignedAgentName: string | null;
  startsAt: Date;
  durationMinutes: number;
  status: string;
  notes: string | null;
}): ViewingListItem {
  return {
    ...row,
    status: parseViewingStatus(row.status),
  };
}

function agentScope(role: Role, userId: string, filterAgentId?: string | null) {
  if (filterAgentId) return filterAgentId;
  if (canFilterViewingsByAnyAgent(role)) return null;
  return userId;
}

export async function listViewingsInRange(
  organizationId: string,
  role: Role,
  userId: string,
  range: { from: Date; to: Date },
  filterAgentId?: string | null,
): Promise<ViewingListItem[]> {
  if (!canReadViewings(role)) return [];

  const scopedAgent = agentScope(role, userId, filterAgentId);

  return withOrgContext(organizationId, async (tx) => {
    const conditions = [
      eq(viewings.organizationId, organizationId),
      gte(viewings.startsAt, range.from),
      lte(viewings.startsAt, range.to),
    ];
    if (scopedAgent) {
      conditions.push(eq(viewings.assignedAgentId, scopedAgent));
    }

    const rows = await tx
      .select(viewingSelect())
      .from(viewings)
      .innerJoin(clients, eq(clients.id, viewings.clientId))
      .innerJoin(properties, eq(properties.id, viewings.propertyId))
      .leftJoin(users, eq(users.id, viewings.assignedAgentId))
      .where(and(...conditions))
      .orderBy(asc(viewings.startsAt));

    return rows.map(mapRow);
  });
}

export async function listViewingsSorted(
  organizationId: string,
  role: Role,
  userId: string,
  options?: { filterAgentId?: string | null; limit?: number },
): Promise<ViewingListItem[]> {
  if (!canReadViewings(role)) return [];

  const scopedAgent = agentScope(role, userId, options?.filterAgentId ?? null);
  const limit = options?.limit ?? 200;

  return withOrgContext(organizationId, async (tx) => {
    const conditions = [eq(viewings.organizationId, organizationId)];
    if (scopedAgent) {
      conditions.push(eq(viewings.assignedAgentId, scopedAgent));
    }

    const rows = await tx
      .select(viewingSelect())
      .from(viewings)
      .innerJoin(clients, eq(clients.id, viewings.clientId))
      .innerJoin(properties, eq(properties.id, viewings.propertyId))
      .leftJoin(users, eq(users.id, viewings.assignedAgentId))
      .where(and(...conditions))
      .orderBy(desc(viewings.startsAt))
      .limit(limit);

    return rows.map(mapRow);
  });
}

export async function listViewingsForClient(
  organizationId: string,
  role: Role,
  userId: string,
  clientId: string,
): Promise<ViewingListItem[]> {
  if (!canReadViewings(role)) return [];

  const scopedAgent = canFilterViewingsByAnyAgent(role) ? null : userId;

  return withOrgContext(organizationId, async (tx) => {
    const conditions = [
      eq(viewings.organizationId, organizationId),
      eq(viewings.clientId, clientId),
    ];
    if (scopedAgent) {
      conditions.push(eq(viewings.assignedAgentId, scopedAgent));
    }

    const rows = await tx
      .select(viewingSelect())
      .from(viewings)
      .innerJoin(clients, eq(clients.id, viewings.clientId))
      .innerJoin(properties, eq(properties.id, viewings.propertyId))
      .leftJoin(users, eq(users.id, viewings.assignedAgentId))
      .where(and(...conditions))
      .orderBy(desc(viewings.startsAt));

    return rows.map(mapRow);
  });
}

export async function listViewingsForProperty(
  organizationId: string,
  role: Role,
  userId: string,
  propertyId: string,
): Promise<ViewingListItem[]> {
  if (!canReadViewings(role)) return [];

  const scopedAgent = canFilterViewingsByAnyAgent(role) ? null : userId;

  return withOrgContext(organizationId, async (tx) => {
    const conditions = [
      eq(viewings.organizationId, organizationId),
      eq(viewings.propertyId, propertyId),
    ];
    if (scopedAgent) {
      conditions.push(eq(viewings.assignedAgentId, scopedAgent));
    }

    const rows = await tx
      .select(viewingSelect())
      .from(viewings)
      .innerJoin(clients, eq(clients.id, viewings.clientId))
      .innerJoin(properties, eq(properties.id, viewings.propertyId))
      .leftJoin(users, eq(users.id, viewings.assignedAgentId))
      .where(and(...conditions))
      .orderBy(desc(viewings.startsAt));

    return rows.map(mapRow);
  });
}

export async function getViewingById(
  organizationId: string,
  viewingId: string,
): Promise<ViewingListItem | null> {
  return withOrgContext(organizationId, async (tx) => {
    const [row] = await tx
      .select(viewingSelect())
      .from(viewings)
      .innerJoin(clients, eq(clients.id, viewings.clientId))
      .innerJoin(properties, eq(properties.id, viewings.propertyId))
      .leftJoin(users, eq(users.id, viewings.assignedAgentId))
      .where(and(eq(viewings.organizationId, organizationId), eq(viewings.id, viewingId)))
      .limit(1);

    return row ? mapRow(row) : null;
  });
}

/** Active viewings in org for conflict checks (optionally excluding one id). */
export async function listActiveViewingIntervals(
  organizationId: string,
  excludeViewingId?: string,
): Promise<ViewingInterval[]> {
  return withOrgContext(organizationId, async (tx) => {
    const conditions = [eq(viewings.organizationId, organizationId)];
    if (excludeViewingId) {
      conditions.push(ne(viewings.id, excludeViewingId));
    }

    const rows = await tx
      .select({
        id: viewings.id,
        startsAt: viewings.startsAt,
        durationMinutes: viewings.durationMinutes,
        status: viewings.status,
        assignedAgentId: viewings.assignedAgentId,
        propertyId: viewings.propertyId,
        clientName: clients.name,
        propertyTitle: properties.title,
      })
      .from(viewings)
      .innerJoin(clients, eq(clients.id, viewings.clientId))
      .innerJoin(properties, eq(properties.id, viewings.propertyId))
      .where(and(...conditions));

    return rows
      .filter((r) => isActiveViewingStatus(parseViewingStatus(r.status)))
      .map((r) => ({
        id: r.id,
        startsAt: r.startsAt,
        durationMinutes: r.durationMinutes,
        status: parseViewingStatus(r.status),
        assignedAgentId: r.assignedAgentId,
        propertyId: r.propertyId,
        clientName: r.clientName,
        propertyTitle: r.propertyTitle,
      }));
  });
}

export async function countUpcomingViewingsForAgent(
  organizationId: string,
  agentId: string,
): Promise<number> {
  return withOrgContext(organizationId, async (tx) => {
    const [row] = await tx
      .select({ count: sql<number>`count(*)::int` })
      .from(viewings)
      .where(
        and(
          eq(viewings.organizationId, organizationId),
          eq(viewings.assignedAgentId, agentId),
          gte(viewings.startsAt, new Date()),
          sql`${viewings.status} IN ('scheduled', 'confirmed')`,
        ),
      );
    return row?.count ?? 0;
  });
}
