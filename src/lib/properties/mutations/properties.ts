import "server-only";

import { eq } from "drizzle-orm";
import type { z } from "zod";

import { recordAuditEvent } from "@/lib/audit/log";
import type { OrgContext } from "@/lib/authz/guards";
import {
  canAssignListing,
  canCreateProperty,
  canDeleteProperty,
  canUpdateProperty,
} from "@/lib/properties/authorization";
import {
  loadPropertyPublicSnapshot,
  maybeNotifySavedSearchAlertsOnEligibilityChange,
} from "@/lib/marketplace/public-eligibility";
import { regenerateMatchesForProperty } from "@/lib/matching/service";
import { recordMarketplacePriceSnapshot } from "@/lib/marketplace/price-snapshots";
import { logPropertyActivity } from "@/lib/properties/activity-log";
import {
  PROPERTY_STATUS_LABELS,
  type PropertyStatus,
} from "@/lib/properties/domain";
import { properties, propertyModerationEvents } from "@/lib/db/schema";
import { withOrgContext } from "@/lib/db/tenant";
import { ForbiddenError, NotFoundError } from "@/lib/errors";
import type { propertyFormSchema } from "@/lib/validation/properties";

type PropertyForm = z.infer<typeof propertyFormSchema>;

async function getAccess(organizationId: string, propertyId: string) {
  return withOrgContext(organizationId, async (tx) => {
    const [row] = await tx
      .select({
        id: properties.id,
        title: properties.title,
        status: properties.status,
        price: properties.price,
        listingAgentId: properties.listingAgentId,
        createdById: properties.createdById,
        transactionType: properties.transactionType,
      })
      .from(properties)
      .where(eq(properties.id, propertyId))
      .limit(1);
    return row ?? null;
  });
}

function moderationStatusForPublish(status: PropertyForm["status"]): string {
  if (status === "active") return "pending_review";
  return "draft";
}

function rowToValues(data: PropertyForm, organizationId: string, context: OrgContext) {
  return {
    organizationId,
    title: data.title,
    status: data.status,
    transactionType: data.transactionType,
    price: data.price,
    currency: data.currency,
    addressLine1: data.addressLine1,
    addressLine2: data.addressLine2,
    city: data.city,
    neighborhood: data.neighborhood,
    country: data.country ?? "",
    latitude: data.latitude,
    longitude: data.longitude,
    propertyType: data.propertyType,
    bedrooms: data.bedrooms,
    bathrooms: data.bathrooms,
    sizeSqm: data.sizeSqm,
    floor: data.floor,
    yearBuilt: data.yearBuilt,
    parking: data.parking,
    furnished: data.furnished ?? false,
    amenities: data.amenities,
    description: data.description,
    listingAgentId: data.listingAgentId,
    internalRef: data.internalRef,
    marketplaceVisible: data.marketplaceVisible ?? true,
    marketplaceWhatsappPhone: data.marketplaceWhatsappPhone,
    createdById: context.user.id,
    listingModerationStatus: moderationStatusForPublish(data.status),
  };
}

export async function createProperty(
  context: OrgContext,
  data: PropertyForm,
): Promise<{ id: string }> {
  if (!canCreateProperty(context.role)) {
    throw new ForbiddenError("Your role cannot create properties.");
  }
  if (data.listingAgentId && !canAssignListing(context.role)) {
    throw new ForbiddenError("Your role cannot assign listing agents on create.");
  }

  const id = await withOrgContext(context.organization.id, async (tx) => {
    const listingAgentId =
      data.listingAgentId === null
        ? null
        : (data.listingAgentId ?? context.user.id);

    const [row] = await tx
      .insert(properties)
      .values({
        ...rowToValues(data, context.organization.id, context),
        listingAgentId,
      })
      .returning({ id: properties.id });

    await logPropertyActivity(tx, {
      organizationId: context.organization.id,
      propertyId: row!.id,
      type: "property_created",
      summary: `${data.title} was created`,
      actorUserId: context.user.id,
    });

    if (data.status === "active") {
      await tx.insert(propertyModerationEvents).values({
        propertyId: row!.id,
        organizationId: context.organization.id,
        actorUserId: context.user.id,
        action: "submitted",
        fromStatus: "draft",
        toStatus: "pending_review",
      });
    }

    return row!.id;
  });

  try {
    await regenerateMatchesForProperty(context.organization.id, id);

    const after = await loadPropertyPublicSnapshot(context.organization.id, id);
    await maybeNotifySavedSearchAlertsOnEligibilityChange(
      context.organization.id,
      id,
      null,
      after,
    );
  } catch (error) {
    console.error("[nexa/properties] post-create hooks failed", error);
  }

  return { id };
}

export async function updateProperty(
  context: OrgContext,
  propertyId: string,
  data: PropertyForm,
): Promise<void> {
  const existing = await getAccess(context.organization.id, propertyId);
  if (!existing) throw new NotFoundError("Property not found.");
  if (!canUpdateProperty(context.role, context.user.id, existing)) {
    throw new ForbiddenError("You cannot edit this property.");
  }
  if (
    data.listingAgentId !== existing.listingAgentId &&
    !canAssignListing(context.role)
  ) {
    throw new ForbiddenError("Your role cannot reassign listing agents.");
  }

  const statusChanging = data.status !== existing.status;
  const priceChanging = data.price !== existing.price;

  const beforePublic = await loadPropertyPublicSnapshot(context.organization.id, propertyId);

  await withOrgContext(context.organization.id, async (tx) => {
    await tx
      .update(properties)
      .set({
        title: data.title,
        status: data.status,
        transactionType: data.transactionType,
        price: data.price,
        currency: data.currency,
        addressLine1: data.addressLine1,
        addressLine2: data.addressLine2,
        city: data.city,
        neighborhood: data.neighborhood,
        country: data.country ?? "",
        latitude: data.latitude,
        longitude: data.longitude,
        propertyType: data.propertyType,
        bedrooms: data.bedrooms,
        bathrooms: data.bathrooms,
        sizeSqm: data.sizeSqm,
        floor: data.floor,
        yearBuilt: data.yearBuilt,
        parking: data.parking,
        furnished: data.furnished ?? false,
        amenities: data.amenities,
        description: data.description,
        listingAgentId: data.listingAgentId,
        internalRef: data.internalRef,
        marketplaceVisible: data.marketplaceVisible ?? true,
        marketplaceWhatsappPhone: data.marketplaceWhatsappPhone,
        ...(data.status === "archived"
          ? { archivedAt: new Date() }
          : existing.status === "archived"
            ? { archivedAt: null }
            : {}),
        ...(data.status === "active" && existing.status !== "active"
          ? {
              publishedAt: new Date(),
              listingModerationStatus: "pending_review",
            }
          : {}),
        ...(data.status !== "active" && data.status !== existing.status
          ? { listingModerationStatus: "draft" }
          : data.status === "active"
            ? {}
            : {}),
      })
      .where(eq(properties.id, propertyId));

    await logPropertyActivity(tx, {
      organizationId: context.organization.id,
      propertyId,
      type: "details_updated",
      summary: "Details updated",
      actorUserId: context.user.id,
    });

    if (statusChanging) {
      await logPropertyActivity(tx, {
        organizationId: context.organization.id,
        propertyId,
        type: "status_changed",
        summary: `Status → ${PROPERTY_STATUS_LABELS[data.status]}`,
        actorUserId: context.user.id,
        metadata: { from: existing.status, to: data.status },
      });
    }

    if (priceChanging) {
      await logPropertyActivity(tx, {
        organizationId: context.organization.id,
        propertyId,
        type: "price_changed",
        summary: "Price updated",
        actorUserId: context.user.id,
        metadata: { from: existing.price, to: data.price },
      });
      if (data.price) {
        await recordMarketplacePriceSnapshot(tx, {
          organizationId: context.organization.id,
          propertyId,
          price: data.price,
          currency: data.currency,
          city: data.city,
          neighborhood: data.neighborhood,
          propertyType: data.propertyType,
          transactionType: data.transactionType,
          sizeSqm: data.sizeSqm,
        });
      }
    }
  });

  await regenerateMatchesForProperty(context.organization.id, propertyId);

  const afterPublic = await loadPropertyPublicSnapshot(context.organization.id, propertyId);
  await maybeNotifySavedSearchAlertsOnEligibilityChange(
    context.organization.id,
    propertyId,
    beforePublic,
    afterPublic,
  );
}

export async function archiveProperty(context: OrgContext, propertyId: string): Promise<void> {
  const existing = await getAccess(context.organization.id, propertyId);
  if (!existing) throw new NotFoundError("Property not found.");
  if (!canUpdateProperty(context.role, context.user.id, existing)) {
    throw new ForbiddenError("You cannot archive this property.");
  }

  await withOrgContext(context.organization.id, async (tx) => {
    await tx
      .update(properties)
      .set({ status: "archived", archivedAt: new Date() })
      .where(eq(properties.id, propertyId));

    await logPropertyActivity(tx, {
      organizationId: context.organization.id,
      propertyId,
      type: "archived",
      summary: "Archived",
      actorUserId: context.user.id,
    });
  });

  await regenerateMatchesForProperty(context.organization.id, propertyId);
}

export async function deleteProperty(context: OrgContext, propertyId: string): Promise<void> {
  if (!canDeleteProperty(context.role)) {
    throw new ForbiddenError("Your role cannot delete properties.");
  }

  const existing = await getAccess(context.organization.id, propertyId);
  if (!existing) throw new NotFoundError("Property not found.");

  await withOrgContext(context.organization.id, async (tx) => {
    await tx.delete(properties).where(eq(properties.id, propertyId));
  });

  await recordAuditEvent({
    organizationId: context.organization.id,
    actorUserId: context.user.id,
    action: "property.deleted",
    resourceType: "property",
    resourceId: propertyId,
    metadata: { title: existing.title },
  });
}

export async function setPropertyStatus(
  context: OrgContext,
  propertyId: string,
  status: PropertyStatus,
): Promise<void> {
  console.log("========== NEXA_ALERT_TRACE setPropertyStatus ENTER ==========", {
    organizationId: context.organization.id,
    propertyId,
    status,
  });

  const existing = await getAccess(context.organization.id, propertyId);
  if (!existing) throw new NotFoundError("Property not found.");
  if (!canUpdateProperty(context.role, context.user.id, existing)) {
    throw new ForbiddenError("You cannot change this property's status.");
  }
  if (existing.status === status) {
    console.log("========== NEXA_ALERT_TRACE setPropertyStatus NOOP (same status) ==========");
    return;
  }

  const beforePublic = await loadPropertyPublicSnapshot(context.organization.id, propertyId);

  const moderationPatch =
    status === "active"
      ? existing.status !== "active"
        ? { listingModerationStatus: "pending_review" as const }
        : {}
      : { listingModerationStatus: "draft" as const };

  await withOrgContext(context.organization.id, async (tx) => {
    await tx
      .update(properties)
      .set({
        status,
        archivedAt: status === "archived" ? new Date() : null,
        publishedAt: status === "active" ? new Date() : undefined,
        ...moderationPatch,
      })
      .where(eq(properties.id, propertyId));

    if (status === "active" && existing.status !== "active") {
      await tx.insert(propertyModerationEvents).values({
        propertyId,
        organizationId: context.organization.id,
        actorUserId: context.user.id,
        action: "submitted",
        fromStatus: "draft",
        toStatus: "pending_review",
      });
    }

    await logPropertyActivity(tx, {
      organizationId: context.organization.id,
      propertyId,
      type: status === "archived" ? "archived" : "status_changed",
      summary: `Status → ${PROPERTY_STATUS_LABELS[status]}`,
      actorUserId: context.user.id,
      metadata: { from: existing.status, to: status },
    });
  });

  await regenerateMatchesForProperty(context.organization.id, propertyId);

  const afterPublic = await loadPropertyPublicSnapshot(context.organization.id, propertyId);
  await maybeNotifySavedSearchAlertsOnEligibilityChange(
    context.organization.id,
    propertyId,
    beforePublic,
    afterPublic,
  );
}

export async function closePropertyListing(
  context: OrgContext,
  propertyId: string,
  partyName: string,
): Promise<void> {
  const trimmed = partyName.trim();
  if (!trimmed) {
    throw new ForbiddenError("Enter who bought or rented this listing.");
  }

  const existing = await getAccess(context.organization.id, propertyId);
  if (!existing) throw new NotFoundError("Property not found.");
  if (!canUpdateProperty(context.role, context.user.id, existing)) {
    throw new ForbiddenError("You cannot change this property's status.");
  }

  const status: PropertyStatus =
    existing.transactionType === "rent" ? "rented" : "sold";
  if (existing.status === status) return;

  const partyDetail =
    existing.transactionType === "rent"
      ? `Qiramarrësi: ${trimmed}`
      : `Blerësi: ${trimmed}`;

  const beforePublic = await loadPropertyPublicSnapshot(context.organization.id, propertyId);

  await withOrgContext(context.organization.id, async (tx) => {
    await tx
      .update(properties)
      .set({
        status,
        archivedAt: null,
      })
      .where(eq(properties.id, propertyId));

    await logPropertyActivity(tx, {
      organizationId: context.organization.id,
      propertyId,
      type: "status_changed",
      summary: `${PROPERTY_STATUS_LABELS[status]} · ${trimmed}`,
      detail: partyDetail,
      actorUserId: context.user.id,
      metadata: { from: existing.status, to: status, partyName: trimmed },
    });
  });

  await regenerateMatchesForProperty(context.organization.id, propertyId);

  const afterPublic = await loadPropertyPublicSnapshot(context.organization.id, propertyId);
  await maybeNotifySavedSearchAlertsOnEligibilityChange(
    context.organization.id,
    propertyId,
    beforePublic,
    afterPublic,
  );
}

export async function setMarketplaceVisible(
  context: OrgContext,
  propertyId: string,
  visible: boolean,
): Promise<void> {
  console.log("========== NEXA_ALERT_TRACE setMarketplaceVisible ENTER ==========", {
    organizationId: context.organization.id,
    propertyId,
    visible,
  });

  const existing = await getAccess(context.organization.id, propertyId);
  if (!existing) throw new NotFoundError("Property not found.");
  if (!canUpdateProperty(context.role, context.user.id, existing)) {
    throw new ForbiddenError("You cannot edit this property.");
  }

  const beforePublic = await loadPropertyPublicSnapshot(context.organization.id, propertyId);

  await withOrgContext(context.organization.id, async (tx) => {
    await tx
      .update(properties)
      .set({ marketplaceVisible: visible })
      .where(eq(properties.id, propertyId));

    await logPropertyActivity(tx, {
      organizationId: context.organization.id,
      propertyId,
      type: "details_updated",
      summary: visible ? "Shown on marketplace" : "Hidden from marketplace",
      actorUserId: context.user.id,
    });
  });

  const afterPublic = await loadPropertyPublicSnapshot(context.organization.id, propertyId);
  await maybeNotifySavedSearchAlertsOnEligibilityChange(
    context.organization.id,
    propertyId,
    beforePublic,
    afterPublic,
  );
}

export async function setPropertyMarketplaceWhatsappPhone(
  context: OrgContext,
  propertyId: string,
  whatsappPhone: string | null,
): Promise<void> {
  const existing = await getAccess(context.organization.id, propertyId);
  if (!existing) throw new NotFoundError("Property not found.");
  if (!canUpdateProperty(context.role, context.user.id, existing)) {
    throw new ForbiddenError("You cannot edit this property.");
  }

  await withOrgContext(context.organization.id, async (tx) => {
    await tx
      .update(properties)
      .set({ marketplaceWhatsappPhone: whatsappPhone })
      .where(eq(properties.id, propertyId));

    await logPropertyActivity(tx, {
      organizationId: context.organization.id,
      propertyId,
      type: "details_updated",
      summary: whatsappPhone ? "Marketplace WhatsApp number updated" : "Marketplace WhatsApp number removed",
      actorUserId: context.user.id,
    });
  });
}

export async function assignListingAgent(
  context: OrgContext,
  propertyId: string,
  listingAgentId: string | null,
): Promise<void> {
  if (!canAssignListing(context.role)) {
    throw new ForbiddenError("Your role cannot assign listing agents.");
  }

  const existing = await getAccess(context.organization.id, propertyId);
  if (!existing) throw new NotFoundError("Property not found.");
  if (!canUpdateProperty(context.role, context.user.id, existing)) {
    throw new ForbiddenError("You cannot edit this property.");
  }

  await withOrgContext(context.organization.id, async (tx) => {
    await tx
      .update(properties)
      .set({ listingAgentId })
      .where(eq(properties.id, propertyId));

    await logPropertyActivity(tx, {
      organizationId: context.organization.id,
      propertyId,
      type: "details_updated",
      summary: listingAgentId ? "Listing agent assigned" : "Listing agent cleared",
      actorUserId: context.user.id,
      metadata: { listingAgentId },
    });
  });
}
