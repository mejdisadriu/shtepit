import "server-only";

import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  ilike,
  lte,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import {
  clients,
  dealActivities,
  dealDocuments,
  deals,
  properties,
  storageObjects,
  users,
} from "@/lib/db/schema";
import { withOrgContext } from "@/lib/db/tenant";
import type { DealStatus } from "@/lib/deals/domain";
import type { TransactionType } from "@/lib/properties/domain";
import { publicUrlForObject } from "@/lib/media/service";
import type { DealListQuery } from "@/lib/validation/deals";

export type DealSummary = {
  id: string;
  status: DealStatus;
  transactionType: TransactionType;
  agreedPrice: string | null;
  currency: string;
  commissionAmount: string | null;
  expectedCloseDate: string | null;
  actualCloseDate: string | null;
  clientId: string;
  clientName: string;
  propertyId: string;
  propertyTitle: string;
  assignedAgentName: string | null;
  updatedAt: Date;
};

export type PaginatedDeals = {
  items: DealSummary[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

function sortColumn(sort: DealListQuery["sort"]) {
  switch (sort) {
    case "created_at":
      return deals.createdAt;
    case "expected_close_date":
      return deals.expectedCloseDate;
    case "actual_close_date":
      return deals.actualCloseDate;
    case "status":
      return deals.status;
    default:
      return deals.updatedAt;
  }
}

function buildWhere(orgId: string, query: DealListQuery): SQL | undefined {
  const parts: SQL[] = [eq(deals.organizationId, orgId)];

  if (query.status) parts.push(eq(deals.status, query.status));
  if (query.assignedAgentId) {
    parts.push(eq(deals.assignedAgentId, query.assignedAgentId));
  }
  if (query.closeFrom) {
    parts.push(gte(deals.actualCloseDate, query.closeFrom));
  }
  if (query.closeTo) {
    parts.push(lte(deals.actualCloseDate, query.closeTo));
  }

  if (query.q) {
    const term = `%${query.q.replace(/%/g, "")}%`;
    parts.push(
      or(ilike(clients.name, term), ilike(properties.title, term), ilike(deals.notes, term))!,
    );
  }

  return parts.length === 1 ? parts[0] : and(...parts);
}

export async function listDeals(
  organizationId: string,
  query: DealListQuery,
): Promise<PaginatedDeals> {
  return withOrgContext(organizationId, async (tx) => {
    const where = buildWhere(organizationId, query);
    const order = query.dir === "asc" ? asc(sortColumn(query.sort)) : desc(sortColumn(query.sort));

    const agent = users;
    const [totalRow] = await tx
      .select({ value: count(deals.id) })
      .from(deals)
      .innerJoin(clients, eq(clients.id, deals.clientId))
      .innerJoin(properties, eq(properties.id, deals.propertyId))
      .where(where);

    const total = totalRow?.value ?? 0;
    const pageSize = query.pageSize;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.min(query.page, totalPages);
    const offset = (page - 1) * pageSize;

    const rows = await tx
      .select({
        id: deals.id,
        status: deals.status,
        transactionType: deals.transactionType,
        agreedPrice: deals.agreedPrice,
        currency: deals.currency,
        commissionAmount: deals.commissionAmount,
        expectedCloseDate: deals.expectedCloseDate,
        actualCloseDate: deals.actualCloseDate,
        clientId: deals.clientId,
        clientName: clients.name,
        propertyId: deals.propertyId,
        propertyTitle: properties.title,
        assignedAgentName: agent.name,
        updatedAt: deals.updatedAt,
      })
      .from(deals)
      .innerJoin(clients, eq(clients.id, deals.clientId))
      .innerJoin(properties, eq(properties.id, deals.propertyId))
      .leftJoin(agent, eq(agent.id, deals.assignedAgentId))
      .where(where)
      .orderBy(order)
      .limit(pageSize)
      .offset(offset);

    return {
      items: rows.map((row) => ({
        id: row.id,
        status: row.status as DealStatus,
        transactionType: row.transactionType as TransactionType,
        agreedPrice: row.agreedPrice,
        currency: row.currency,
        commissionAmount: row.commissionAmount,
        expectedCloseDate: row.expectedCloseDate,
        actualCloseDate: row.actualCloseDate,
        clientId: row.clientId,
        clientName: row.clientName,
        propertyId: row.propertyId,
        propertyTitle: row.propertyTitle,
        assignedAgentName: row.assignedAgentName,
        updatedAt: row.updatedAt,
      })),
      total,
      page,
      pageSize,
      totalPages,
    };
  });
}

export type DealDetail = {
  id: string;
  status: DealStatus;
  transactionType: TransactionType;
  agreedPrice: string | null;
  currency: string;
  commissionType: string;
  commissionValue: string | null;
  commissionAmount: string | null;
  expectedCloseDate: string | null;
  actualCloseDate: string | null;
  clientId: string;
  clientName: string;
  clientStage: string;
  propertyId: string;
  propertyTitle: string;
  propertyStatus: string;
  assignedAgentId: string | null;
  assignedAgentName: string | null;
  createdByName: string | null;
  coAgentId: string | null;
  referralAgentId: string | null;
  notes: string | null;
  cancellationReason: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export async function getDealById(
  organizationId: string,
  dealId: string,
): Promise<DealDetail | null> {
  return withOrgContext(organizationId, async (tx) => {
    const agent = alias(users, "deal_agent");
    const creator = alias(users, "deal_creator");
    const [row] = await tx
      .select({
        id: deals.id,
        status: deals.status,
        transactionType: deals.transactionType,
        agreedPrice: deals.agreedPrice,
        currency: deals.currency,
        commissionType: deals.commissionType,
        commissionValue: deals.commissionValue,
        commissionAmount: deals.commissionAmount,
        expectedCloseDate: deals.expectedCloseDate,
        actualCloseDate: deals.actualCloseDate,
        clientId: deals.clientId,
        clientName: clients.name,
        clientStage: clients.stage,
        propertyId: deals.propertyId,
        propertyTitle: properties.title,
        propertyStatus: properties.status,
        assignedAgentId: deals.assignedAgentId,
        assignedAgentName: agent.name,
        createdByName: creator.name,
        coAgentId: deals.coAgentId,
        referralAgentId: deals.referralAgentId,
        notes: deals.notes,
        cancellationReason: deals.cancellationReason,
        createdAt: deals.createdAt,
        updatedAt: deals.updatedAt,
      })
      .from(deals)
      .innerJoin(clients, eq(clients.id, deals.clientId))
      .innerJoin(properties, eq(properties.id, deals.propertyId))
      .leftJoin(agent, eq(agent.id, deals.assignedAgentId))
      .leftJoin(creator, eq(creator.id, deals.createdById))
      .where(and(eq(deals.organizationId, organizationId), eq(deals.id, dealId)))
      .limit(1);

    if (!row) return null;
    return {
      ...row,
      status: row.status as DealStatus,
      transactionType: row.transactionType as TransactionType,
    };
  });
}

export async function listActivitiesForDeal(organizationId: string, dealId: string) {
  return withOrgContext(organizationId, async (tx) =>
    tx
      .select()
      .from(dealActivities)
      .where(and(eq(dealActivities.organizationId, organizationId), eq(dealActivities.dealId, dealId)))
      .orderBy(desc(dealActivities.occurredAt)),
  );
}

export type DealDocumentView = {
  id: string;
  label: string;
  mimeType: string;
  byteSize: number;
  url: string;
  createdAt: Date;
};

export async function listDocumentsForDeal(
  organizationId: string,
  dealId: string,
): Promise<DealDocumentView[]> {
  return withOrgContext(organizationId, async (tx) => {
    const rows = await tx
      .select({
        id: dealDocuments.id,
        label: dealDocuments.label,
        mimeType: storageObjects.mimeType,
        byteSize: storageObjects.byteSize,
        objectId: storageObjects.id,
        createdAt: dealDocuments.createdAt,
      })
      .from(dealDocuments)
      .innerJoin(storageObjects, eq(storageObjects.id, dealDocuments.storageObjectId))
      .where(and(eq(dealDocuments.organizationId, organizationId), eq(dealDocuments.dealId, dealId)))
      .orderBy(desc(dealDocuments.createdAt));

    return rows.map((row) => ({
      id: row.id,
      label: row.label,
      mimeType: row.mimeType,
      byteSize: row.byteSize,
      url: publicUrlForObject(organizationId, row.objectId),
      createdAt: row.createdAt,
    }));
  });
}

export type DealMonthStats = {
  closedCount: number;
  commissionTotal: string;
  currencyNote: string;
};

export async function getDealStatsForCurrentMonth(
  organizationId: string,
): Promise<DealMonthStats> {
  return withOrgContext(organizationId, async (tx) => {
    const startOfMonth = sql`date_trunc('month', current_date)::date`;
    const [row] = await tx
      .select({
        closedCount: sql<number>`cast(count(*) as int)`,
        commissionTotal: sql<string>`coalesce(sum(${deals.commissionAmount}), 0)::text`,
      })
      .from(deals)
      .where(
        and(
          eq(deals.organizationId, organizationId),
          eq(deals.status, "closed"),
          gte(deals.actualCloseDate, startOfMonth),
        ),
      );

    return {
      closedCount: row?.closedCount ?? 0,
      commissionTotal: row?.commissionTotal ?? "0",
      currencyNote: "Totals sum stored amounts; mixed currencies are not converted.",
    };
  });
}

export type ClosedDealMonthRow = {
  id: string;
  propertyTitle: string;
  clientName: string;
  actualCloseDate: string | null;
  commissionAmount: string | null;
  currency: string;
  closedByName: string | null;
  closedAt: Date | null;
};

export async function listClosedDealsThisMonth(
  organizationId: string,
): Promise<ClosedDealMonthRow[]> {
  return withOrgContext(organizationId, async (tx) => {
    const startOfMonth = sql`date_trunc('month', current_date)::date`;
    const closer = alias(users, "deal_closer");

    const rows = await tx
      .select({
        id: deals.id,
        propertyTitle: properties.title,
        clientName: clients.name,
        actualCloseDate: deals.actualCloseDate,
        commissionAmount: deals.commissionAmount,
        currency: deals.currency,
        closedByName: closer.name,
        closedAt: dealActivities.occurredAt,
      })
      .from(deals)
      .innerJoin(clients, eq(clients.id, deals.clientId))
      .innerJoin(properties, eq(properties.id, deals.propertyId))
      .leftJoin(
        dealActivities,
        and(
          eq(dealActivities.dealId, deals.id),
          eq(dealActivities.organizationId, organizationId),
          eq(dealActivities.type, "deal_closed"),
        ),
      )
      .leftJoin(closer, eq(closer.id, dealActivities.actorUserId))
      .where(
        and(
          eq(deals.organizationId, organizationId),
          eq(deals.status, "closed"),
          gte(deals.actualCloseDate, startOfMonth),
        ),
      )
      .orderBy(desc(deals.actualCloseDate), desc(dealActivities.occurredAt));

    const seen = new Set<string>();
    const out: ClosedDealMonthRow[] = [];
    for (const row of rows) {
      if (seen.has(row.id)) continue;
      seen.add(row.id);
      out.push(row);
    }
    return out;
  });
}

export async function searchDealsForAi(
  organizationId: string,
  input: {
    query?: string;
    status?: DealStatus;
    limit?: number;
  },
) {
  const query: DealListQuery = {
    q: input.query,
    status: input.status,
    sort: "updated_at",
    dir: "desc",
    page: 1,
    pageSize: input.limit ?? 10,
  };
  const page = await listDeals(organizationId, query);
  return page.items;
}
