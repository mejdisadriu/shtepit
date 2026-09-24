import "server-only";

import { and, count, eq, gte, isNotNull, lt, lte, sql, type SQL } from "drizzle-orm";

import { clients, deals, properties } from "@/lib/db/schema";
import { withOrgContext } from "@/lib/db/tenant";
import { listMembers } from "@/lib/organizations/queries";
import type { PerformanceQuery } from "@/lib/performance/period";
import { resolvePerformanceRange, type PerformanceRange } from "@/lib/performance/period";
import type { AgentPerformanceMetrics, TeamPerformanceRow } from "@/lib/performance/types";

export type { AgentPerformanceMetrics, TeamPerformanceRow };

function timestampInRange(
  column: typeof properties.createdAt | typeof clients.createdAt,
  range: PerformanceRange,
): SQL | undefined {
  if (range.period === "all") return undefined;
  const parts: SQL[] = [];
  if (range.start) parts.push(gte(column, range.start));
  if (range.end) parts.push(lt(column, range.end));
  return parts.length === 0 ? undefined : parts.length === 1 ? parts[0] : and(...parts);
}

function closeDateInRange(range: PerformanceRange): SQL {
  const parts: SQL[] = [eq(deals.status, "closed"), isNotNull(deals.actualCloseDate)];
  if (range.period !== "all") {
    if (range.start) {
      parts.push(gte(deals.actualCloseDate, range.start.toISOString().slice(0, 10)));
    }
    if (range.end) {
      const endInclusive = new Date(range.end);
      endInclusive.setUTCDate(endInclusive.getUTCDate() - 1);
      parts.push(lte(deals.actualCloseDate, endInclusive.toISOString().slice(0, 10)));
    }
  }
  return and(...parts)!;
}

export async function getAgentPerformanceMetrics(
  organizationId: string,
  userId: string,
  range: PerformanceRange,
): Promise<AgentPerformanceMetrics> {
  return withOrgContext(organizationId, async (tx) => {
    const createdFilter = timestampInRange(properties.createdAt, range);

    const propertyWhere = and(
      eq(properties.organizationId, organizationId),
      eq(properties.createdById, userId),
      ...(createdFilter ? [createdFilter] : []),
    );

    const [propCount] = await tx
      .select({ value: count() })
      .from(properties)
      .where(propertyWhere);

    const statusRows = await tx
      .select({
        status: properties.status,
        value: count(),
      })
      .from(properties)
      .where(propertyWhere)
      .groupBy(properties.status);

    const propertiesByStatus: Record<string, number> = {};
    for (const row of statusRows) {
      propertiesByStatus[row.status] = row.value;
    }

    const clientAddedWhere = and(
      eq(clients.organizationId, organizationId),
      eq(clients.createdById, userId),
      ...(timestampInRange(clients.createdAt, range)
        ? [timestampInRange(clients.createdAt, range)!]
        : []),
    );

    const [clientsAddedRow] = await tx
      .select({ value: count() })
      .from(clients)
      .where(clientAddedWhere);

    const [assignedRow] = await tx
      .select({ value: count() })
      .from(clients)
      .where(
        and(eq(clients.organizationId, organizationId), eq(clients.assignedAgentId, userId)),
      );

    const dealWhere = and(
      eq(deals.organizationId, organizationId),
      eq(deals.assignedAgentId, userId),
      closeDateInRange(range),
    );

    const [dealRow] = await tx
      .select({
        closed: count(),
        commission: sql<string>`coalesce(sum(${deals.commissionAmount}), 0)::text`,
      })
      .from(deals)
      .where(dealWhere);

    return {
      userId,
      propertiesRegistered: propCount?.value ?? 0,
      propertiesByStatus,
      clientsAdded: clientsAddedRow?.value ?? 0,
      clientsCurrentlyAssigned: assignedRow?.value ?? 0,
      dealsClosed: dealRow?.closed ?? 0,
      commissionTotal: dealRow?.commission ?? "0",
      currencyNote: "Commission sums stored amounts; mixed currencies are not converted.",
    };
  });
}

export async function getTeamPerformance(
  organizationId: string,
  query: PerformanceQuery,
): Promise<{ range: PerformanceRange; rows: TeamPerformanceRow[] }> {
  const range = resolvePerformanceRange(query);
  const members = await listMembers(organizationId);

  const metrics = await Promise.all(
    members.map((m) => getAgentPerformanceMetrics(organizationId, m.userId, range)),
  );

  const rows: TeamPerformanceRow[] = members.map((m, i) => ({
    ...metrics[i]!,
    membershipId: m.membershipId,
    name: m.name || m.email,
    email: m.email,
    role: m.role,
  }));

  const dir = query.dir === "asc" ? 1 : -1;
  rows.sort((a, b) => {
    switch (query.sort) {
      case "name":
        return dir * a.name.localeCompare(b.name);
      case "properties":
        return dir * (a.propertiesRegistered - b.propertiesRegistered);
      case "deals":
        return dir * (a.dealsClosed - b.dealsClosed);
      case "clientsAdded":
        return dir * (a.clientsAdded - b.clientsAdded);
      default: {
        const ca = Number(a.commissionTotal);
        const cb = Number(b.commissionTotal);
        return dir * (ca - cb);
      }
    }
  });

  return { range, rows };
}
