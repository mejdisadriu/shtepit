import "server-only";

import { and, count, eq, gte, lte, sql, sum } from "drizzle-orm";

import { getDb } from "@/lib/db/client";
import {
  marketplaceInquiryAttempts,
  organizations,
  platformAuditEvents,
  promotionOrders,
  properties,
  propertyModerationEvents,
  propertyPromotions,
  users,
} from "@/lib/db/schema";

export type AdminDashboardFilters = {
  city?: string;
  from?: Date;
  to?: Date;
};

function propertyDateFilter(filters: AdminDashboardFilters) {
  const parts = [];
  if (filters.from) parts.push(gte(properties.createdAt, filters.from));
  if (filters.to) parts.push(lte(properties.createdAt, filters.to));
  if (filters.city?.trim()) parts.push(eq(properties.city, filters.city.trim()));
  return parts.length ? and(...parts) : undefined;
}

export async function getPlatformDashboardMetrics(filters: AdminDashboardFilters = {}) {
  const db = getDb();
  const propertyWhere = propertyDateFilter(filters);

  const [
    usersTotal,
    usersSuspended,
    propertiesTotal,
    listingsActive,
    listingsPending,
    listingsRejected,
    listingsDraft,
    listingsSuspendedMod,
    agenciesRegistered,
    agenciesPending,
    agenciesSuspended,
    premiumActive,
    inquiriesTotal,
    revenueRow,
  ] = await Promise.all([
    db.select({ n: count() }).from(users),
    db.select({ n: count() }).from(users).where(sql`${users.suspendedAt} IS NOT NULL`),
    db
      .select({ n: count() })
      .from(properties)
      .where(propertyWhere),
    db
      .select({ n: count() })
      .from(properties)
      .where(
        and(
          eq(properties.status, "active"),
          eq(properties.listingModerationStatus, "approved"),
          propertyWhere,
        ),
      ),
    db
      .select({ n: count() })
      .from(properties)
      .where(and(eq(properties.listingModerationStatus, "pending_review"), propertyWhere)),
    db
      .select({ n: count() })
      .from(properties)
      .where(and(eq(properties.listingModerationStatus, "rejected"), propertyWhere)),
    db
      .select({ n: count() })
      .from(properties)
      .where(and(eq(properties.listingModerationStatus, "draft"), propertyWhere)),
    db
      .select({ n: count() })
      .from(properties)
      .where(and(eq(properties.listingModerationStatus, "suspended"), propertyWhere)),
    db.select({ n: count() }).from(organizations),
    db
      .select({ n: count() })
      .from(organizations)
      .where(eq(organizations.agencyStatus, "pending")),
    db
      .select({ n: count() })
      .from(organizations)
      .where(eq(organizations.agencyStatus, "suspended")),
    db
      .select({ n: count() })
      .from(propertyPromotions)
      .where(and(eq(propertyPromotions.active, true), sql`${propertyPromotions.expiresAt} > now()`)),
    db.select({ n: count() }).from(marketplaceInquiryAttempts),
    db
      .select({ cents: sum(promotionOrders.amountCents) })
      .from(promotionOrders)
      .where(eq(promotionOrders.status, "paid")),
  ]);

  const revenueCents = Number(revenueRow[0]?.cents ?? 0);
  const totalUsers = usersTotal[0]?.n ?? 0;
  const suspended = usersSuspended[0]?.n ?? 0;

  return {
    totalUsers,
    activeUsers: totalUsers - suspended,
    suspendedUsers: suspended,
    totalProperties: propertiesTotal[0]?.n ?? 0,
    activeListings: listingsActive[0]?.n ?? 0,
    pendingListings: listingsPending[0]?.n ?? 0,
    rejectedListings: listingsRejected[0]?.n ?? 0,
    draftListings: listingsDraft[0]?.n ?? 0,
    suspendedListings: listingsSuspendedMod[0]?.n ?? 0,
    registeredAgencies: agenciesRegistered[0]?.n ?? 0,
    agenciesPending: agenciesPending[0]?.n ?? 0,
    agenciesSuspended: agenciesSuspended[0]?.n ?? 0,
    premiumListings: premiumActive[0]?.n ?? 0,
    totalInquiries: inquiriesTotal[0]?.n ?? 0,
    revenueCents,
    revenueEur: revenueCents / 100,
  };
}

export async function getMonthlyRevenueSeries(months = 6): Promise<{ month: string; cents: number }[]> {
  const db = getDb();
  const rows = await db.execute<{ month: string; cents: string }>(sql`
    SELECT to_char(date_trunc('month', paid_at), 'YYYY-MM') AS month,
           COALESCE(SUM(amount_cents), 0)::text AS cents
    FROM promotion_orders
    WHERE status = 'paid' AND paid_at IS NOT NULL
      AND paid_at >= (date_trunc('month', now()) - (${months - 1} * interval '1 month'))
    GROUP BY 1
    ORDER BY 1
  `);
  return rows.map((r) => ({ month: r.month, cents: Number(r.cents) }));
}

export async function getListingsByCity(limit = 8): Promise<{ city: string; count: number }[]> {
  const db = getDb();
  const rows = await db
    .select({ city: properties.city, n: count() })
    .from(properties)
    .where(eq(properties.status, "active"))
    .groupBy(properties.city)
    .orderBy(sql`count(*) DESC`)
    .limit(limit);
  return rows.map((r) => ({ city: r.city || "—", count: r.n }));
}

export async function getRecentPlatformActivity(limit = 15) {
  const db = getDb();
  const audits = await db
    .select({
      kind: sql<string>`'audit'`,
      at: platformAuditEvents.createdAt,
      label: platformAuditEvents.action,
      meta: platformAuditEvents.metadata,
    })
    .from(platformAuditEvents)
    .orderBy(sql`${platformAuditEvents.createdAt} DESC`)
    .limit(limit);

  const mods = await db
    .select({
      kind: sql<string>`'moderation'`,
      at: propertyModerationEvents.createdAt,
      label: propertyModerationEvents.action,
      meta: sql`jsonb_build_object('propertyId', ${propertyModerationEvents.propertyId})`,
    })
    .from(propertyModerationEvents)
    .orderBy(sql`${propertyModerationEvents.createdAt} DESC`)
    .limit(limit);

  return [...audits, ...mods]
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, limit);
}

export async function listDistinctPropertyCities(): Promise<string[]> {
  const db = getDb();
  const rows = await db
    .selectDistinct({ city: properties.city })
    .from(properties)
    .where(sql`${properties.city} IS NOT NULL AND ${properties.city} <> ''`)
    .orderBy(properties.city)
    .limit(200);
  return rows.map((r) => r.city!).filter(Boolean);
}