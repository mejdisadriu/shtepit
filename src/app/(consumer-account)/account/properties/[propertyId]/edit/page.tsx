import { notFound } from "next/navigation";

import { AccountPropertyForm } from "@/components/account/account-property-form";
import { AccountPropertyWizard } from "@/components/account/account-property-wizard";
import { AccountPropertyRowActions } from "@/components/account/account-property-row-actions";
import { isObjectStorageConfigured } from "@/lib/config/integrations";
import { requirePrivateSeller } from "@/lib/private-seller/guards";
import { getPrivateSellerProperty } from "@/lib/private-seller/queries";

export default async function AccountEditPropertyPage({
  params,
}: {
  params: Promise<{ propertyId: string }>;
}) {
  const ctx = await requirePrivateSeller();
  const { propertyId } = await params;
  const property = await getPrivateSellerProperty(ctx, propertyId);
  if (!property) notFound();

  const storageReady = isObjectStorageConfigured();

  const displayStatus =
    property.status === "sold" || property.status === "rented" || property.status === "archived"
      ? "closed"
      : property.status === "active"
        ? "live"
        : "draft";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">Ndrysho listimin</h1>
          <p className="mt-1 text-[13px] text-muted-foreground">{property.title}</p>
        </div>
        <AccountPropertyRowActions
          propertyId={property.id}
          displayStatus={displayStatus}
          transactionType={property.transactionType as "sale" | "rent"}
        />
      </div>
      {displayStatus === "draft" ? (
        <AccountPropertyWizard
          storageReady={storageReady}
          initialStep="location"
          defaults={{
            propertyId: property.id,
            title: property.title,
            transactionType: property.transactionType,
            propertyType: property.propertyType ?? "",
            price: property.price ?? "",
            currency: property.currency,
            city: property.city ?? "",
            neighborhood: property.neighborhood ?? "",
            addressLine1: property.addressLine1 ?? "",
            bedrooms: property.bedrooms != null ? String(property.bedrooms) : "",
            bathrooms: property.bathrooms != null ? String(property.bathrooms) : "",
            sizeSqm: property.sizeSqm ?? "",
            floor: property.floor != null ? String(property.floor) : "",
            yearBuilt: property.yearBuilt != null ? String(property.yearBuilt) : "",
            furnished: property.furnished,
            amenities: Array.isArray(property.amenities) ? property.amenities : [],
            description: property.description ?? "",
            contactEmail: property.guestContactEmail ?? ctx.user.email,
            contactPhone: property.guestContactPhone ?? property.marketplaceWhatsappPhone ?? "",
          }}
        />
      ) : (
        <AccountPropertyForm
          mode="edit"
          storageReady={storageReady}
          showPriceInsight
          defaults={{
            propertyId: property.id,
            title: property.title,
            transactionType: property.transactionType,
            propertyType: property.propertyType ?? "",
            price: property.price ?? "",
            currency: property.currency,
            city: property.city ?? "",
            neighborhood: property.neighborhood ?? "",
            addressLine1: property.addressLine1 ?? "",
            bedrooms: property.bedrooms != null ? String(property.bedrooms) : "",
            bathrooms: property.bathrooms != null ? String(property.bathrooms) : "",
            sizeSqm: property.sizeSqm ?? "",
            floor: property.floor != null ? String(property.floor) : "",
            yearBuilt: property.yearBuilt != null ? String(property.yearBuilt) : "",
            furnished: property.furnished,
            amenities: Array.isArray(property.amenities) ? property.amenities : [],
            description: property.description ?? "",
            contactEmail: property.guestContactEmail ?? ctx.user.email,
            contactPhone: property.guestContactPhone ?? property.marketplaceWhatsappPhone ?? "",
          }}
        />
      )}
    </div>
  );
}
