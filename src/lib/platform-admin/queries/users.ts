import "server-only";

import { and, desc, eq, ilike, or, sql } from "drizzle-orm";

import { getDb } from "@/lib/db/client";
import { memberships, organizations, properties, users } from "@/lib/db/schema";

export type AdminUserQuery = {
  q?: string;
  suspended?: "all" | "yes" | "no";
  page?: number;
  pageSize?: number;
};

export async function searchPlatformUsers(query: AdminUserQuery) {
  const db = getDb();
  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.min(50, Math.max(10, query.pageSize ?? 20));
  const offset = (page - 1) * pageSize;

  const filters = [];
  if (query.q?.trim()) {
    const term = `%${query.q.trim()}%`;
    filters.push(or(ilike(users.name, term), ilike(users.email, term)));
  }
  if (query.suspended === "yes") filters.push(sql`${users.suspendedAt} IS NOT NULL`);
  if (query.suspended === "no") filters.push(sql`${users.suspendedAt} IS NULL`);

  const where = filters.length ? and(...filters) : undefined;

  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      emailVerified: users.emailVerified,
      accountKind: users.accountKind,
      suspendedAt: users.suspendedAt,
      suspensionReason: users.suspensionReason,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(where)
    .orderBy(desc(users.createdAt))
    .limit(pageSize)
    .offset(offset);

  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(users).where(where);
  return { rows, total: n ?? 0, page, pageSize };
}

export async function getPlatformUserDetail(userId: string) {
  const db = getDb();
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) return null;

  const orgs = await db
    .select({
      orgId: organizations.id,
      orgName: organizations.name,
      orgSlug: organizations.slug,
      role: memberships.role,
      agencyStatus: organizations.agencyStatus,
    })
    .from(memberships)
    .innerJoin(organizations, eq(organizations.id, memberships.organizationId))
    .where(eq(memberships.userId, userId));

  const listingCounts = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(properties)
    .where(eq(properties.createdById, userId));

  return {
    user,
    organizations: orgs,
    listingsPublished: listingCounts[0]?.n ?? 0,
  };
}