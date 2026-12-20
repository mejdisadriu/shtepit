import "server-only";

import { and, desc, eq, sql } from "drizzle-orm";

import { getDb } from "@/lib/db/client";
import {
  organizations,
  promotionOrders,
  promotionPackages,
  properties,
  users,
} from "@/lib/db/schema";

export async function listPromotionOrders(
  status: string | "all" = "all",
  page = 1,
  pageSize = 25,
) {
  const db = getDb();
  const offset = (page - 1) * pageSize;
  const filters = status !== "all" ? eq(promotionOrders.status, status) : undefined;

  const rows = await db
    .select({
      id: promotionOrders.id,
      status: promotionOrders.status,
      amountCents: promotionOrders.amountCents,
      currency: promotionOrders.currency,
      paidAt: promotionOrders.paidAt,
      createdAt: promotionOrders.createdAt,
      providerReference: promotionOrders.providerReference,
      packageName: promotionPackages.name,
      propertyTitle: properties.title,
      orgName: organizations.name,
      purchaserName: users.name,
      purchaserEmail: users.email,
    })
    .from(promotionOrders)
    .innerJoin(promotionPackages, eq(promotionPackages.id, promotionOrders.packageId))
    .innerJoin(properties, eq(properties.id, promotionOrders.propertyId))
    .innerJoin(organizations, eq(organizations.id, promotionOrders.organizationId))
    .innerJoin(users, eq(users.id, promotionOrders.purchaserUserId))
    .where(filters)
    .orderBy(desc(promotionOrders.createdAt))
    .limit(pageSize)
    .offset(offset);

  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(promotionOrders)
    .where(filters);

  return { rows, total: n ?? 0, page, pageSize };
}

export async function paymentStatusSummary() {
  const db = getDb();
  const rows = await db
    .select({
      status: promotionOrders.status,
      n: sql<number>`count(*)::int`,
      cents: sql<number>`coalesce(sum(${promotionOrders.amountCents}), 0)::int`,
    })
    .from(promotionOrders)
    .groupBy(promotionOrders.status);

  return rows;
}