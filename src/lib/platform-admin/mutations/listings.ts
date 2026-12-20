import "server-only";

import { eq } from "drizzle-orm";

import { getDb } from "@/lib/db/client";
import { properties, propertyModerationEvents } from "@/lib/db/schema";
import {
  loadPropertyPublicSnapshot,
  maybeNotifySavedSearchAlertsOnEligibilityChange,
} from "@/lib/marketplace/public-eligibility";
import type { PlatformAdminContext } from "@/lib/platform-admin/guards";
import { canModerateListings } from "@/lib/platform-admin/guards";
import { recordPlatformAuditEvent } from "@/lib/platform-admin/audit";
import type { ListingModerationStatus } from "@/lib/platform-admin/domain";
import { ForbiddenError, NotFoundError } from "@/lib/errors";

async function loadPropertyRow(propertyId: string) {
  const [row] = await getDb()
    .select()
    .from(properties)
    .where(eq(properties.id, propertyId))
    .limit(1);
  return row ?? null;
}

async function transitionModeration(
  ctx: PlatformAdminContext,
  propertyId: string,
  toStatus: ListingModerationStatus,
  action: string,
  reason?: string | null,
): Promise<void> {
  if (!canModerateListings(ctx.role)) {
    throw new ForbiddenError("Your role cannot moderate listings.");
  }

  const existing = await loadPropertyRow(propertyId);
  if (!existing) throw new NotFoundError("Property not found.");
  const fromStatus = existing.listingModerationStatus;

  const beforePublic = await loadPropertyPublicSnapshot(existing.organizationId, propertyId);

  await getDb()
    .update(properties)
    .set({
      listingModerationStatus: toStatus,
      moderationRejectedReason: toStatus === "rejected" ? reason?.trim() || null : null,
      moderatedAt: new Date(),
      moderatedById: ctx.user.id,
    })
    .where(eq(properties.id, propertyId));

  await getDb().insert(propertyModerationEvents).values({
    propertyId,
    organizationId: existing.organizationId,
    actorUserId: ctx.user.id,
    action,
    fromStatus,
    toStatus,
    reason: reason?.trim() || null,
  });

  const afterPublic = await loadPropertyPublicSnapshot(existing.organizationId, propertyId);
  await maybeNotifySavedSearchAlertsOnEligibilityChange(
    existing.organizationId,
    propertyId,
    beforePublic,
    afterPublic,
  );

  await recordPlatformAuditEvent({
    actorUserId: ctx.user.id,
    action: `listing.${action}`,
    resourceType: "property",
    resourceId: propertyId,
    metadata: { fromStatus, toStatus, reason: reason ?? null },
  });
}

export async function approveListing(ctx: PlatformAdminContext, propertyId: string) {
  await transitionModeration(ctx, propertyId, "approved", "approved");
}

export async function rejectListing(
  ctx: PlatformAdminContext,
  propertyId: string,
  reason: string,
) {
  if (!reason.trim()) throw new ForbiddenError("A rejection reason is required.");
  await transitionModeration(ctx, propertyId, "rejected", "rejected", reason);
}

export async function suspendListing(
  ctx: PlatformAdminContext,
  propertyId: string,
  reason: string,
) {
  await transitionModeration(ctx, propertyId, "suspended", "suspended", reason);
}

export async function restoreListing(ctx: PlatformAdminContext, propertyId: string) {
  await transitionModeration(ctx, propertyId, "approved", "restored");
}

export async function deleteFraudulentListing(
  ctx: PlatformAdminContext,
  propertyId: string,
  reason: string,
) {
  if (!canModerateListings(ctx.role)) {
    throw new ForbiddenError("Your role cannot delete listings.");
  }
  const existing = await loadPropertyRow(propertyId);
  if (!existing) throw new NotFoundError("Property not found.");

  await getDb().delete(properties).where(eq(properties.id, propertyId));

  await getDb().insert(propertyModerationEvents).values({
    propertyId,
    organizationId: existing.organizationId,
    actorUserId: ctx.user.id,
    action: "deleted",
    fromStatus: existing.listingModerationStatus,
    toStatus: null,
    reason: reason.trim() || null,
  });

  await recordPlatformAuditEvent({
    actorUserId: ctx.user.id,
    action: "listing.deleted",
    resourceType: "property",
    resourceId: propertyId,
    metadata: { reason },
  });
}

export async function adminEditListingFields(
  ctx: PlatformAdminContext,
  propertyId: string,
  patch: { title?: string; description?: string; price?: string },
) {
  if (!canModerateListings(ctx.role)) {
    throw new ForbiddenError("Your role cannot edit listings.");
  }
  const existing = await loadPropertyRow(propertyId);
  if (!existing) throw new NotFoundError("Property not found.");

  const updates: Partial<typeof properties.$inferInsert> = {};
  if (patch.title?.trim()) updates.title = patch.title.trim();
  if (patch.description !== undefined) updates.description = patch.description;
  if (patch.price?.trim()) updates.price = patch.price.trim();

  if (Object.keys(updates).length === 0) return;

  await getDb().update(properties).set(updates).where(eq(properties.id, propertyId));

  await getDb().insert(propertyModerationEvents).values({
    propertyId,
    organizationId: existing.organizationId,
    actorUserId: ctx.user.id,
    action: "edited",
    fromStatus: existing.listingModerationStatus,
    toStatus: existing.listingModerationStatus,
    reason: "admin_edit",
  });

  await recordPlatformAuditEvent({
    actorUserId: ctx.user.id,
    action: "listing.edited",
    resourceType: "property",
    resourceId: propertyId,
    metadata: { fields: Object.keys(updates) },
  });
}