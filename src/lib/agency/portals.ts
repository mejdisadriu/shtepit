import "server-only";

import { and, desc, eq, sql } from "drizzle-orm";

import { env } from "@/lib/config/env";
import {
  buyerShortlistItems,
  buyerShortlists,
  clients,
  ownerPortalLinks,
  properties,
  propertyActivities,
  viewings,
} from "@/lib/db/schema";
import type { Database } from "@/lib/db/client";
import { withOrgContext } from "@/lib/db/tenant";
import type { OrgContext } from "@/lib/authz/guards";
import {
  generatePortalToken,
  hashPortalToken,
  isPortalLinkExpired,
  isPortalLinkRevoked,
  portalLinkExpiresAt,
} from "@/lib/agency/tokens";

export type OwnerPortalCreated = {
  linkId: string;
  token: string;
  url: string;
  expiresAt: Date | null;
};

export async function createOwnerPortalLink(
  context: OrgContext,
  propertyId: string,
  label?: string,
): Promise<OwnerPortalCreated> {
  const token = generatePortalToken();
  const tokenHash = hashPortalToken(token, env().AUTH_SECRET ?? "dev-portal-secret", "owner");
  const expiresAt = portalLinkExpiresAt();
  let linkId = "";

  await withOrgContext(context.organization.id, async (tx) => {
    const [inserted] = await tx
      .insert(ownerPortalLinks)
      .values({
        organizationId: context.organization.id,
        propertyId,
        tokenHash,
        label: label?.trim() || null,
        expiresAt,
        createdById: context.user.id,
      })
      .returning({ id: ownerPortalLinks.id });

    linkId = inserted!.id;
  });

  const url = `${env().APP_URL}/owner/${token}`;
  return { linkId, token, url, expiresAt };
}

export async function loadOwnerPortalByToken(
  token: string,
  db: Database,
): Promise<
  | {
      property: {
        id: string;
        title: string;
        status: string;
        city: string | null;
        price: string | null;
        currency: string;
      };
      stats: {
        viewingsScheduled: number;
        viewingsCompleted: number;
        inquiries: number;
        lastActivityAt: Date | null;
      };
      label: string | null;
    }
  | null
> {
  const tokenHash = hashPortalToken(token, env().AUTH_SECRET ?? "dev-portal-secret", "owner");
  const [link] = await db
    .select({
      organizationId: ownerPortalLinks.organizationId,
      propertyId: ownerPortalLinks.propertyId,
      expiresAt: ownerPortalLinks.expiresAt,
      revokedAt: ownerPortalLinks.revokedAt,
      label: ownerPortalLinks.label,
    })
    .from(ownerPortalLinks)
    .where(eq(ownerPortalLinks.tokenHash, tokenHash))
    .limit(1);

  if (!link || isPortalLinkRevoked(link.revokedAt)) return null;
  if (isPortalLinkExpired(link.expiresAt)) return null;

  const [property] = await db
    .select({
      id: properties.id,
      title: properties.title,
      status: properties.status,
      city: properties.city,
      price: properties.price,
      currency: properties.currency,
    })
    .from(properties)
    .where(
      and(eq(properties.organizationId, link.organizationId), eq(properties.id, link.propertyId)),
    )
    .limit(1);

  if (!property) return null;

  const [viewingStats] = await db
    .select({
      scheduled: sql<number>`count(*) filter (where ${viewings.status} in ('scheduled', 'confirmed'))::int`,
      completed: sql<number>`count(*) filter (where ${viewings.status} = 'completed')::int`,
    })
    .from(viewings)
    .where(
      and(eq(viewings.organizationId, link.organizationId), eq(viewings.propertyId, link.propertyId)),
    );

  const [activityRow] = await db
    .select({ occurredAt: propertyActivities.occurredAt })
    .from(propertyActivities)
    .where(
      and(
        eq(propertyActivities.organizationId, link.organizationId),
        eq(propertyActivities.propertyId, link.propertyId),
      ),
    )
    .orderBy(desc(propertyActivities.occurredAt))
    .limit(1);

  const [inquiryRow] = await db
    .select({ value: sql<number>`count(*)::int` })
    .from(clients)
    .where(
      and(
        eq(clients.organizationId, link.organizationId),
        eq(clients.sourcePropertyId, link.propertyId),
        eq(clients.source, "marketplace"),
      ),
    );

  return {
    property,
    stats: {
      viewingsScheduled: Number(viewingStats?.scheduled ?? 0),
      viewingsCompleted: Number(viewingStats?.completed ?? 0),
      inquiries: Number(inquiryRow?.value ?? 0),
      lastActivityAt: activityRow?.occurredAt ?? null,
    },
    label: link.label,
  };
}

export type BuyerShortlistCreated = {
  shortlistId: string;
  token: string;
  url: string;
  expiresAt: Date | null;
};

export async function createBuyerShortlist(
  context: OrgContext,
  clientId: string,
  propertyIds: string[],
  title?: string,
): Promise<BuyerShortlistCreated> {
  const token = generatePortalToken();
  const tokenHash = hashPortalToken(token, env().AUTH_SECRET ?? "dev-portal-secret", "shortlist");
  const expiresAt = portalLinkExpiresAt();

  const shortlistId = await withOrgContext(context.organization.id, async (tx) => {
    const [row] = await tx
      .insert(buyerShortlists)
      .values({
        organizationId: context.organization.id,
        clientId,
        title: title?.trim() || "Shortlist",
        tokenHash,
        expiresAt,
        createdById: context.user.id,
      })
      .returning({ id: buyerShortlists.id });

    const uniqueIds = [...new Set(propertyIds)];
    if (uniqueIds.length > 0) {
      await tx.insert(buyerShortlistItems).values(
        uniqueIds.map((propertyId, index) => ({
          organizationId: context.organization.id,
          shortlistId: row!.id,
          propertyId,
          sortOrder: index,
        })),
      );
    }
    return row!.id;
  });

  return {
    shortlistId,
    token,
    url: `${env().APP_URL}/share/${token}`,
    expiresAt,
  };
}

export async function loadBuyerShortlistByToken(token: string, db: Database) {
  const tokenHash = hashPortalToken(token, env().AUTH_SECRET ?? "dev-portal-secret", "shortlist");
  const [list] = await db
    .select({
      id: buyerShortlists.id,
      organizationId: buyerShortlists.organizationId,
      title: buyerShortlists.title,
      expiresAt: buyerShortlists.expiresAt,
      revokedAt: buyerShortlists.revokedAt,
    })
    .from(buyerShortlists)
    .where(eq(buyerShortlists.tokenHash, tokenHash))
    .limit(1);

  if (!list || isPortalLinkRevoked(list.revokedAt)) return null;
  if (isPortalLinkExpired(list.expiresAt)) return null;

  const items = await db
    .select({
      itemId: buyerShortlistItems.id,
      propertyId: buyerShortlistItems.propertyId,
      sortOrder: buyerShortlistItems.sortOrder,
      interest: buyerShortlistItems.interest,
      buyerFeedback: buyerShortlistItems.buyerFeedback,
      title: properties.title,
      city: properties.city,
      price: properties.price,
      currency: properties.currency,
      status: properties.status,
    })
    .from(buyerShortlistItems)
    .innerJoin(
      properties,
      and(
        eq(properties.organizationId, buyerShortlistItems.organizationId),
        eq(properties.id, buyerShortlistItems.propertyId),
      ),
    )
    .where(
      and(
        eq(buyerShortlistItems.organizationId, list.organizationId),
        eq(buyerShortlistItems.shortlistId, list.id),
      ),
    )
    .orderBy(buyerShortlistItems.sortOrder);

  return { shortlist: list, items };
}

export async function submitBuyerShortlistFeedback(
  token: string,
  itemId: string,
  interest: "unknown" | "interested" | "maybe" | "pass",
  buyerFeedback: string | null,
  db: Database,
): Promise<boolean> {
  const loaded = await loadBuyerShortlistByToken(token, db);
  if (!loaded) return false;
  const item = loaded.items.find((i) => i.itemId === itemId);
  if (!item) return false;

  await db
    .update(buyerShortlistItems)
    .set({
      interest,
      buyerFeedback: buyerFeedback?.trim() || null,
    })
    .where(
      and(
        eq(buyerShortlistItems.organizationId, loaded.shortlist.organizationId),
        eq(buyerShortlistItems.id, itemId),
      ),
    );

  return true;
}
