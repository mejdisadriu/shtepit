import "server-only";

import { and, desc, eq } from "drizzle-orm";

import { loadPropertyPublicSnapshot, isPropertyPubliclyEligible } from "@/lib/marketplace/public-eligibility";
import { activities, clients, properties } from "@/lib/db/schema";
import { withOrgContext } from "@/lib/db/tenant";
import type { PropertyStatus } from "@/lib/properties/domain";
import { listProperties, getPropertyById, type PropertySummary } from "@/lib/properties/queries/properties";
import type { PropertyListQuery } from "@/lib/validation/properties";
import { GUEST_LISTINGS_ORG_ID } from "@/lib/properties/guest-listings-config";
import type { PrivateSellerContext } from "@/lib/private-seller/guards";

export type PrivateListingStatus = "draft" | "live" | "closed";

export type PrivateListingRow = PropertySummary & {
  displayStatus: PrivateListingStatus;
  listingUrl: string;
  emailVerified: boolean;
};

export type PrivateSellerInquiry = {
  id: string;
  propertyId: string;
  propertyTitle: string;
  name: string;
  email: string | null;
  phone: string | null;
  message: string | null;
  receivedAt: Date;
};

function displayStatusForProperty(
  status: PropertyStatus,
  publiclyEligible: boolean,
): PrivateListingStatus {
  if (status === "sold" || status === "rented" || status === "archived") return "closed";
  if (status === "active" && publiclyEligible) return "live";
  return "draft";
}

export async function listPrivateSellerProperties(
  ctx: PrivateSellerContext,
  query: PropertyListQuery,
  emailVerified: boolean,
): Promise<{ items: PrivateListingRow[]; total: number; page: number; totalPages: number }> {
  const result = await listProperties(ctx.organizationId, query, {
    scopedToUserId: ctx.user.id,
  });

  const items: PrivateListingRow[] = [];
  for (const row of result.items) {
    const snapshot = await loadPropertyPublicSnapshot(ctx.organizationId, row.id);
    const eligible = snapshot ? isPropertyPubliclyEligible(snapshot) : false;
    items.push({
      ...row,
      displayStatus: displayStatusForProperty(row.status, eligible),
      listingUrl: `/listing/${row.id}`,
      emailVerified,
    });
  }

  return {
    items,
    total: result.total,
    page: result.page,
    totalPages: result.totalPages,
  };
}

export async function getPrivateSellerProperty(
  ctx: PrivateSellerContext,
  propertyId: string,
) {
  return getPropertyById(ctx.organizationId, propertyId, { scopedToUserId: ctx.user.id });
}

export async function listPrivateSellerInquiries(
  ctx: PrivateSellerContext,
): Promise<PrivateSellerInquiry[]> {
  return withOrgContext(ctx.organizationId, async (tx) => {
    const rows = await tx
      .select({
        client: clients,
        propertyTitle: properties.title,
      })
      .from(clients)
      .innerJoin(properties, eq(clients.sourcePropertyId, properties.id))
      .where(
        and(
          eq(clients.source, "marketplace"),
          eq(properties.createdById, ctx.user.id),
          eq(properties.organizationId, GUEST_LISTINGS_ORG_ID),
        ),
      )
      .orderBy(desc(clients.createdAt))
      .limit(100);

    const out: PrivateSellerInquiry[] = [];
    for (const row of rows) {
      const [activity] = await tx
        .select({ detail: activities.detail, summary: activities.summary })
        .from(activities)
        .where(
          and(
            eq(activities.clientId, row.client.id),
            eq(activities.type, "marketplace_inquiry"),
          ),
        )
        .orderBy(desc(activities.occurredAt))
        .limit(1);

      out.push({
        id: row.client.id,
        propertyId: row.client.sourcePropertyId!,
        propertyTitle: row.propertyTitle,
        name: row.client.name,
        email: row.client.email,
        phone: row.client.phone,
        message: activity?.detail ?? row.client.requirements,
        receivedAt: row.client.createdAt,
      });
    }
    return out;
  });
}

export async function countPrivateSellerDraftListings(ctx: PrivateSellerContext): Promise<number> {
  const result = await listProperties(
    ctx.organizationId,
    { page: 1, pageSize: 1, q: "", status: "draft", sort: "updated_at", dir: "desc" },
    { scopedToUserId: ctx.user.id },
  );
  return result.total;
}

export async function countPrivateSellerListings(ctx: PrivateSellerContext): Promise<number> {
  const result = await listProperties(
    ctx.organizationId,
    { page: 1, pageSize: 1, sort: "updated_at", dir: "desc", q: "" },
    { scopedToUserId: ctx.user.id },
  );
  return result.total;
}
