import "server-only";

import { and, count, eq, gte, lt, sql } from "drizzle-orm";

import { clients, deals, viewings } from "@/lib/db/schema";
import { withOrgContext } from "@/lib/db/tenant";
import type { PerformanceRange } from "@/lib/performance/period";

export type PipelineFunnelMetrics = {
  newLeads: number;
  qualified: number;
  viewingsScheduled: number;
  viewingsCompleted: number;
  dealsOpen: number;
  dealsClosed: number;
  conversionLeadToViewing: number | null;
  conversionViewingToDeal: number | null;
};

function rangeFilter(
  column: typeof clients.createdAt,
  range: PerformanceRange,
) {
  if (range.period === "all") return undefined;
  const parts = [];
  if (range.start) parts.push(gte(column, range.start));
  if (range.end) parts.push(lt(column, range.end));
  return parts.length === 1 ? parts[0] : parts.length === 2 ? and(...parts) : undefined;
}

export async function getPipelineFunnelMetrics(
  organizationId: string,
  range: PerformanceRange,
  assignedAgentId?: string | null,
): Promise<PipelineFunnelMetrics> {
  return withOrgContext(organizationId, async (tx) => {
    const clientTime = rangeFilter(clients.createdAt, range);
    const clientBase = and(
      eq(clients.organizationId, organizationId),
      assignedAgentId ? eq(clients.assignedAgentId, assignedAgentId) : undefined,
      clientTime,
    );

    const [leadRow] = await tx
      .select({ value: count() })
      .from(clients)
      .where(clientBase);

    const [qualifiedRow] = await tx
      .select({ value: count() })
      .from(clients)
      .where(and(clientBase, sql`${clients.stage} not in ('new', 'lost')`));

    const viewingTime =
      range.period === "all"
        ? undefined
        : and(
            range.start ? gte(viewings.startsAt, range.start) : undefined,
            range.end ? lt(viewings.startsAt, range.end) : undefined,
          );

    const viewingBase = and(
      eq(viewings.organizationId, organizationId),
      assignedAgentId ? eq(viewings.assignedAgentId, assignedAgentId) : undefined,
      viewingTime,
    );

    const [scheduledRow] = await tx
      .select({ value: count() })
      .from(viewings)
      .where(viewingBase);

    const [completedRow] = await tx
      .select({ value: count() })
      .from(viewings)
      .where(and(viewingBase, eq(viewings.status, "completed")));

    const dealOpenWhere = and(
      eq(deals.organizationId, organizationId),
      assignedAgentId ? eq(deals.assignedAgentId, assignedAgentId) : undefined,
      sql`${deals.status} not in ('closed', 'cancelled')`,
    );

    const [openDealsRow] = await tx
      .select({ value: count() })
      .from(deals)
      .where(dealOpenWhere);

    const closedDealWhere = and(
      eq(deals.organizationId, organizationId),
      eq(deals.status, "closed"),
      assignedAgentId ? eq(deals.assignedAgentId, assignedAgentId) : undefined,
      range.period !== "all" && range.start
        ? gte(deals.actualCloseDate, range.start.toISOString().slice(0, 10))
        : undefined,
      range.period !== "all" && range.end
        ? lt(
            deals.actualCloseDate,
            new Date(range.end.getTime() - 86400000).toISOString().slice(0, 10),
          )
        : undefined,
    );

    const [closedRow] = await tx
      .select({ value: count() })
      .from(deals)
      .where(closedDealWhere);

    const newLeads = Number(leadRow?.value ?? 0);
    const viewingsScheduled = Number(scheduledRow?.value ?? 0);
    const viewingsCompleted = Number(completedRow?.value ?? 0);
    const dealsClosed = Number(closedRow?.value ?? 0);

    const conversionLeadToViewing =
      newLeads > 0 ? Math.round((viewingsScheduled / newLeads) * 1000) / 10 : null;
    const conversionViewingToDeal =
      viewingsCompleted > 0 ? Math.round((dealsClosed / viewingsCompleted) * 1000) / 10 : null;

    return {
      newLeads,
      qualified: Number(qualifiedRow?.value ?? 0),
      viewingsScheduled,
      viewingsCompleted,
      dealsOpen: Number(openDealsRow?.value ?? 0),
      dealsClosed,
      conversionLeadToViewing,
      conversionViewingToDeal,
    };
  });
}
