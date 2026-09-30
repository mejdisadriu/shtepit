import { notFound } from "next/navigation";

import { PropertyDetailView } from "./property-detail";
import { NotConfiguredPanel } from "@/components/properties/storage-not-configured";
import {
  canDeleteProperty,
  canAssignListing,
  canUpdateProperty,
} from "@/lib/properties/authorization";
import {
  getPropertyById,
  listPropertyActivities,
  listPropertyDocuments,
  listPropertyMedia,
} from "@/lib/properties/queries/properties";
import { listMatchesForProperty } from "@/lib/matching/queries";
import { listClients } from "@/lib/crm/queries/clients";
import { clientListQuerySchema } from "@/lib/validation/crm";
import { requireOrg } from "@/lib/authz/guards";
import { integrationStatus } from "@/lib/config/integrations";
import { getMarketplaceSettings } from "@/lib/marketplace/settings";
import { isStorageReady } from "@/lib/storage";
import {
  canCreateViewing,
  canDeleteViewing,
  canFilterViewingsByAnyAgent,
  canUpdateAnyViewing,
  canUpdateViewing,
} from "@/lib/viewings/authorization";
import { listViewingsForProperty } from "@/lib/viewings/queries";
import { listMembers } from "@/lib/organizations/queries";
import { getPriceInsight } from "@/lib/market-intelligence/comparables";
import type { PropertyStatus, PropertyType, TransactionType } from "@/lib/properties/domain";

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ orgSlug: string; propertyId: string }>;
}) {
  const { orgSlug, propertyId } = await params;
  const context = await requireOrg(orgSlug, "property:read");

  const property = await getPropertyById(context.organization.id, propertyId);
  if (!property) notFound();

  const [media, documents, activities, clientMatches, marketplaceSettings, viewings, members, clientsResult] =
    await Promise.all([
      listPropertyMedia(context.organization.id, propertyId),
      listPropertyDocuments(context.organization.id, propertyId),
      listPropertyActivities(context.organization.id, propertyId),
      listMatchesForProperty(context.organization.id, propertyId),
      getMarketplaceSettings(context.organization.id),
      listViewingsForProperty(context.organization.id, context.role, context.user.id, propertyId),
      listMembers(context.organization.id),
      listClients(
        context.organization.id,
        clientListQuerySchema.parse({ sort: "name", dir: "asc", pageSize: 100 }),
      ),
    ]);

  let priceInsight = null;
  try {
    if (property.city && property.propertyType && property.transactionType) {
      priceInsight = await getPriceInsight({
        city: property.city,
        propertyType: property.propertyType,
        transactionType: property.transactionType,
        currency: property.currency,
        neighborhood: property.neighborhood,
        price: property.price,
        excludePropertyId: property.id,
      });
    }
  } catch (error) {
    console.error("[nexa/properties] price insight failed", { propertyId, error });
  }

  const amenities = Array.isArray(property.amenities)
    ? (property.amenities as string[])
    : [];

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <PropertyDetailView
        orgSlug={orgSlug}
        property={{
          id: property.id,
          title: property.title,
          status: property.status as PropertyStatus,
          transactionType: property.transactionType as TransactionType,
          propertyType: (property.propertyType as PropertyType | null) ?? null,
          price: property.price,
          currency: property.currency,
          addressLine1: property.addressLine1,
          city: property.city,
          neighborhood: property.neighborhood,
          country: property.country,
          bedrooms: property.bedrooms,
          bathrooms: property.bathrooms,
          sizeSqm: property.sizeSqm,
          floor: property.floor,
          yearBuilt: property.yearBuilt,
          parking: property.parking,
          furnished: property.furnished,
          latitude: property.latitude,
          longitude: property.longitude,
          amenities,
          description: property.description,
          marketplaceVisible: property.marketplaceVisible,
          marketplaceWhatsappPhone: property.marketplaceWhatsappPhone,
          listingAgentId: property.listingAgentId,
          listingAgentName: property.listingAgentName,
          createdByName: property.createdByName,
        }}
        media={media}
        documents={documents}
        activities={activities}
        storageReady={isStorageReady()}
        storageNotConfiguredPanel={
          !isStorageReady() ? (
            <NotConfiguredPanel status={integrationStatus("object_storage")} />
          ) : null
        }
        canEdit={canUpdateProperty(context.role, context.user.id, {
          listingAgentId: property.listingAgentId,
          createdById: property.createdById,
        })}
        canDelete={canDeleteProperty(context.role)}
        clientMatches={clientMatches}
        orgMarketplaceEnabled={marketplaceSettings.enabled}
        viewings={viewings}
        viewingMembers={members.map((m) => ({ userId: m.userId, name: m.name }))}
        canScheduleViewing={canCreateViewing(context.role)}
        canAssignViewingAgent={canFilterViewingsByAnyAgent(context.role)}
        canDeleteViewing={canDeleteViewing(context.role)}
        canUpdateAnyViewing={canUpdateAnyViewing(context.role)}
        canUpdateOwnViewing={canUpdateViewing(context.role, context.user.id, {
          assignedAgentId: context.user.id,
        })}
        currentUserId={context.user.id}
        clientsForViewing={clientsResult.items.map((c) => ({ id: c.id, name: c.name }))}
        priceInsight={priceInsight}
        listingAgentMembers={members.map((m) => ({ userId: m.userId, name: m.name }))}
        canAssignListingAgent={canAssignListing(context.role)}
      />
    </div>
  );
}
