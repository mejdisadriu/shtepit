import { notFound } from "next/navigation";

import { PropertyDetailView } from "./property-detail";
import { NotConfiguredPanel } from "@/components/properties/storage-not-configured";
import {
  canDeleteProperty,
  canUpdateProperty,
} from "@/lib/properties/authorization";
import {
  getPropertyById,
  listPropertyActivities,
  listPropertyDocuments,
  listPropertyMedia,
} from "@/lib/properties/queries/properties";
import { listMatchesForProperty } from "@/lib/matching/queries";
import { requireOrg } from "@/lib/authz/guards";
import { integrationStatus } from "@/lib/config/integrations";
import { getMarketplaceSettings } from "@/lib/marketplace/settings";
import { isStorageReady } from "@/lib/storage";

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ orgSlug: string; propertyId: string }>;
}) {
  const { orgSlug, propertyId } = await params;
  const context = await requireOrg(orgSlug, "property:read");

  const property = await getPropertyById(context.organization.id, propertyId);
  if (!property) notFound();

  const [media, documents, activities, clientMatches, marketplaceSettings] = await Promise.all([
    listPropertyMedia(context.organization.id, propertyId),
    listPropertyDocuments(context.organization.id, propertyId),
    listPropertyActivities(context.organization.id, propertyId),
    listMatchesForProperty(context.organization.id, propertyId),
    getMarketplaceSettings(context.organization.id),
  ]);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <PropertyDetailView
        orgSlug={orgSlug}
        property={{
          id: property.id,
          title: property.title,
          status: property.status,
          transactionType: property.transactionType,
          price: property.price,
          currency: property.currency,
          addressLine1: property.addressLine1,
          city: property.city,
          neighborhood: property.neighborhood,
          description: property.description,
          bedrooms: property.bedrooms,
          bathrooms: property.bathrooms,
          sizeSqm: property.sizeSqm,
          marketplaceVisible: property.marketplaceVisible,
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
        })}
        canDelete={canDeleteProperty(context.role)}
        clientMatches={clientMatches}
        orgMarketplaceEnabled={marketplaceSettings.enabled}
      />
    </div>
  );
}
