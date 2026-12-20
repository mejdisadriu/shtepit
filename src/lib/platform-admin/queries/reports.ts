import "server-only";

import { and, desc, eq, sql } from "drizzle-orm";

import { getDb } from "@/lib/db/client";
import {
  organizations,
  platformListingReports,
  properties,
  users,
} from "@/lib/db/schema";

export async function listListingReports(status?: string, page = 1, pageSize = 20) {
  const db = getDb();
  const offset = (page - 1) * pageSize;
  const filters = status && status !== "all" ? eq(platformListingReports.status, status) : undefined;

  const rows = await db
    .select({
      id: platformListingReports.id,
      category: platformListingReports.category,
      details: platformListingReports.details,
      status: platformListingReports.status,
      createdAt: platformListingReports.createdAt,
      propertyId: platformListingReports.propertyId,
      propertyTitle: properties.title,
      orgName: organizations.name,
      reporterEmail: platformListingReports.reporterEmail,
      reporterName: users.name,
    })
    .from(platformListingReports)
    .innerJoin(properties, eq(properties.id, platformListingReports.propertyId))
    .innerJoin(organizations, eq(organizations.id, platformListingReports.organizationId))
    .leftJoin(users, eq(users.id, platformListingReports.reporterUserId))
    .where(filters)
    .orderBy(desc(platformListingReports.createdAt))
    .limit(pageSize)
    .offset(offset);

  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(platformListingReports)
    .where(filters);

  return { rows, total: n ?? 0, page, pageSize };
}