import "server-only";

import { and, desc, eq, ilike, sql } from "drizzle-orm";

import { getDb } from "@/lib/db/client";
import { organizationMarketplaceSettings, organizations, properties } from "@/lib/db/schema";
import type { AgencyStatus } from "@/lib/platform-admin/domain";

export type AdminAgencyQuery = {
  status?: AgencyStatus | "all";
  q?: string;
  page?: number;
  pageSize?: number;
};

export async function searchAgencies(query: AdminAgencyQuery) {
  const db = getDb();
  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.min(50, Math.max(10, query.pageSize ?? 20));
  const offset = (page - 1) * pageSize;

  const filters = [];
  if (query.status && query.status !== "all") {
    filters.push(eq(organizations.agencyStatus, query.status));
  }
  if (query.q?.trim()) {
    const term = `%${query.q.trim()}%`;
    filters.push(ilike(organizations.name, term));
  }
  const where = filters.length ? and(...filters) : undefined;

  const rows = await db
    .select({
      id: organizations.id,
      name: organizations.name,
      slug: organizations.slug,
      agencyStatus: organizations.agencyStatus,
      verifiedAt: organizations.verifiedAt,
      suspensionReason: organizations.agencySuspensionReason,
      marketplaceEnabled: organizationMarketplaceSettings.enabled,
      createdAt: organizations.createdAt,
      activeListings: sql<number>`(
        SELECT count(*)::int FROM properties p
        WHERE p.organization_id = ${organizations.id}
          AND p.status = 'active'
          AND p.listing_moderation_status = 'approved'
      )`,
    })
    .from(organizations)
    .leftJoin(
      organizationMarketplaceSettings,
      eq(organizationMarketplaceSettings.organizationId, organizations.id),
    )
    .where(where)
    .orderBy(desc(organizations.createdAt))
    .limit(pageSize)
    .offset(offset);

  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(organizations)
    .where(where);

  return { rows, total: n ?? 0, page, pageSize };
}