import "server-only";

import { and, desc, eq, ilike, or, sql } from "drizzle-orm";

import { getDb } from "@/lib/db/client";
import {
  organizations,
  properties,
  propertyModerationEvents,
  users,
} from "@/lib/db/schema";
import type { ListingModerationStatus } from "@/lib/platform-admin/domain";

export type AdminListingQuery = {
  moderationStatus?: ListingModerationStatus | "all";
  q?: string;
  city?: string;
  organizationId?: string;
  page?: number;
  pageSize?: number;
};

export async function searchListingsForModeration(query: AdminListingQuery) {
  const db = getDb();
  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.min(50, Math.max(10, query.pageSize ?? 20));
  const offset = (page - 1) * pageSize;

  const filters = [];
  if (query.moderationStatus && query.moderationStatus !== "all") {
    filters.push(eq(properties.listingModerationStatus, query.moderationStatus));
  }
  if (query.city?.trim()) filters.push(eq(properties.city, query.city.trim()));
  if (query.organizationId) filters.push(eq(properties.organizationId, query.organizationId));
  if (query.q?.trim()) {
    const term = `%${query.q.trim()}%`;
    filters.push(
      or(ilike(properties.title, term), ilike(properties.city, term), ilike(properties.internalRef, term)),
    );
  }

  const where = filters.length ? and(...filters) : undefined;

  const rows = await db
    .select({
      id: properties.id,
      organizationId: properties.organizationId,
      orgName: organizations.name,
      orgSlug: organizations.slug,
      agencyStatus: organizations.agencyStatus,
      title: properties.title,
      city: properties.city,
      price: properties.price,
      currency: properties.currency,
      status: properties.status,
      moderationStatus: properties.listingModerationStatus,
      rejectedReason: properties.moderationRejectedReason,
      marketplaceVisible: properties.marketplaceVisible,
      updatedAt: properties.updatedAt,
      publishedAt: properties.publishedAt,
    })
    .from(properties)
    .innerJoin(organizations, eq(organizations.id, properties.organizationId))
    .where(where)
    .orderBy(desc(properties.updatedAt))
    .limit(pageSize)
    .offset(offset);

  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(properties).where(where);

  return { rows, total: n ?? 0, page, pageSize };
}

export async function getListingModerationHistory(propertyId: string) {
  const db = getDb();
  return db
    .select({
      id: propertyModerationEvents.id,
      action: propertyModerationEvents.action,
      fromStatus: propertyModerationEvents.fromStatus,
      toStatus: propertyModerationEvents.toStatus,
      reason: propertyModerationEvents.reason,
      createdAt: propertyModerationEvents.createdAt,
      actorName: users.name,
      actorEmail: users.email,
    })
    .from(propertyModerationEvents)
    .leftJoin(users, eq(users.id, propertyModerationEvents.actorUserId))
    .where(eq(propertyModerationEvents.propertyId, propertyId))
    .orderBy(desc(propertyModerationEvents.createdAt));
}

export async function findPossibleDuplicateListings(propertyId: string) {
  const db = getDb();
  const [base] = await db
    .select({
      title: properties.title,
      city: properties.city,
      price: properties.price,
      organizationId: properties.organizationId,
    })
    .from(properties)
    .where(eq(properties.id, propertyId))
    .limit(1);
  if (!base || !base.city || !base.price) return [];

  const titlePattern = `%${base.title.slice(0, Math.min(base.title.length, 24))}%`;
  return db
    .select({
      id: properties.id,
      title: properties.title,
      city: properties.city,
      price: properties.price,
      moderationStatus: properties.listingModerationStatus,
      orgName: organizations.name,
    })
    .from(properties)
    .innerJoin(organizations, eq(organizations.id, properties.organizationId))
    .where(
      and(
        sql`${properties.id} <> ${propertyId}::uuid`,
        eq(properties.city, base.city),
        eq(properties.price, base.price),
        ilike(properties.title, titlePattern),
      ),
    )
    .limit(10);
}