/**
 * Property vocabulary — statuses, transaction types, amenities.
 * Client-safe.
 */
import { PROPERTY_TYPES, PROPERTY_TYPE_LABELS, type PropertyType } from "@/lib/crm/domain";

export { PROPERTY_TYPES, PROPERTY_TYPE_LABELS, type PropertyType };

export const PROPERTY_STATUSES = [
  "draft",
  "active",
  "reserved",
  "sold",
  "rented",
  "archived",
] as const;

export type PropertyStatus = (typeof PROPERTY_STATUSES)[number];

export const PROPERTY_STATUS_LABELS: Record<PropertyStatus, string> = {
  draft: "Draft",
  active: "Active",
  reserved: "Reserved",
  sold: "Sold",
  rented: "Rented",
  archived: "Archived",
};

export const TRANSACTION_TYPES = ["sale", "rent"] as const;
export type TransactionType = (typeof TRANSACTION_TYPES)[number];

export const TRANSACTION_LABELS: Record<TransactionType, string> = {
  sale: "For sale",
  rent: "For rent",
};

export const AMENITIES = [
  "elevator",
  "balcony",
  "terrace",
  "garden",
  "pool",
  "garage",
  "air_conditioning",
  "heating",
  "fireplace",
  "storage",
  "security",
  "concierge",
  "pet_friendly",
  "wheelchair_access",
] as const;

export type Amenity = (typeof AMENITIES)[number];

export const AMENITY_LABELS: Record<Amenity, string> = {
  elevator: "Elevator",
  balcony: "Balcony",
  terrace: "Terrace",
  garden: "Garden",
  pool: "Pool",
  garage: "Garage",
  air_conditioning: "Air conditioning",
  heating: "Heating",
  fireplace: "Fireplace",
  storage: "Storage room",
  security: "Security",
  concierge: "Concierge",
  pet_friendly: "Pet friendly",
  wheelchair_access: "Wheelchair access",
};

export function formatPropertyPrice(
  price: string | number | null,
  currency = "EUR",
): string | null {
  if (price === null || price === "") return null;
  const n = Number(price);
  if (!Number.isFinite(n)) return null;
  const symbol =
    currency === "EUR" ? "€" : currency === "USD" ? "$" : currency === "GBP" ? "£" : `${currency} `;
  return `${symbol}${n.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
}

export function formatAddress(parts: {
  addressLine1?: string | null;
  city?: string | null;
  neighborhood?: string | null;
}): string {
  return [parts.neighborhood, parts.addressLine1, parts.city].filter(Boolean).join(", ");
}

export const PROPERTY_ACTIVITY_TYPES = [
  "property_created",
  "details_updated",
  "status_changed",
  "archived",
  "restored",
  "media_added",
  "media_removed",
  "document_added",
  "document_removed",
  "price_changed",
  "deal_created",
  "deal_closed",
  "deal_cancelled",
  "deal_status_changed",
] as const;

export type PropertyActivityType = (typeof PROPERTY_ACTIVITY_TYPES)[number];

export const PROPERTY_ACTIVITY_LABELS: Record<PropertyActivityType, string> = {
  property_created: "Created",
  details_updated: "Details updated",
  status_changed: "Status changed",
  archived: "Archived",
  restored: "Restored",
  media_added: "Media added",
  media_removed: "Media removed",
  document_added: "Document added",
  document_removed: "Document removed",
  price_changed: "Price changed",
  deal_created: "Deal created",
  deal_closed: "Deal closed",
  deal_cancelled: "Deal cancelled",
  deal_status_changed: "Deal status changed",
};
