import type { PublicListingDetail } from "@/lib/marketplace/queries";
import {
  PROPERTY_TYPE_LABELS,
  TRANSACTION_LABELS,
  type PropertyType,
  type TransactionType,
} from "@/lib/properties/domain";

export type ListingFeatureRow = {
  key: string;
  label: string;
  value: string;
};

export function buildListingFeatureRows(listing: PublicListingDetail): ListingFeatureRow[] {
  const rows: ListingFeatureRow[] = [];

  const transaction = TRANSACTION_LABELS[listing.transactionType as TransactionType];
  if (transaction) {
    rows.push({ key: "transaction", label: "Transaction", value: transaction });
  }

  if (listing.propertyType && listing.propertyType in PROPERTY_TYPE_LABELS) {
    rows.push({
      key: "propertyType",
      label: "Property type",
      value: PROPERTY_TYPE_LABELS[listing.propertyType as PropertyType],
    });
  }

  if (listing.sizeSqm) {
    rows.push({ key: "size", label: "Surface", value: `${listing.sizeSqm} m²` });
  }

  if (listing.bedrooms != null) {
    rows.push({
      key: "bedrooms",
      label: "Bedrooms",
      value: String(listing.bedrooms),
    });
  }

  if (listing.bathrooms) {
    rows.push({ key: "bathrooms", label: "Bathrooms", value: listing.bathrooms });
  }

  if (listing.floor != null) {
    rows.push({ key: "floor", label: "Floor", value: String(listing.floor) });
  }

  if (listing.yearBuilt != null) {
    rows.push({ key: "yearBuilt", label: "Year built", value: String(listing.yearBuilt) });
  }

  if (listing.parking?.trim()) {
    rows.push({ key: "parking", label: "Parking", value: listing.parking.trim() });
  }

  if (listing.furnished) {
    rows.push({ key: "furnished", label: "Furnished", value: "Yes" });
  }

  return rows;
}

export function formatListingLocation(listing: PublicListingDetail): string {
  return [
    listing.addressLine1,
    listing.addressLine2,
    listing.neighborhood,
    listing.city,
    listing.country?.trim() ? listing.country : null,
  ]
    .filter((part): part is string => Boolean(part?.trim()))
    .join(", ");
}

export function formatListingUpdatedLine(listing: PublicListingDetail): string | null {
  const date = listing.updatedAt ?? listing.publishedAt;
  if (!date) return null;
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}
