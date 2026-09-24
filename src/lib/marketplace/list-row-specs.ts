import type { PublicListingSummary } from "@/lib/marketplace/queries";
import { AMENITY_LABELS, type Amenity } from "@/lib/properties/domain";

export type ListRowSpecItem = {
  key: string;
  label: string;
};

const MAX_SECONDARY_ITEMS = 8;

export function buildListRowPrimarySpecs(item: PublicListingSummary): ListRowSpecItem[] {
  const rows: ListRowSpecItem[] = [];

  if (item.bedrooms != null) {
    const n = item.bedrooms;
    rows.push({
      key: "bedrooms",
      label: `${n} room${n === 1 ? "" : "s"}`,
    });
  }
  if (item.sizeSqm) {
    rows.push({ key: "size", label: `${item.sizeSqm} m²` });
  }
  if (item.bathrooms) {
    const n = Number(item.bathrooms);
    rows.push({
      key: "bathrooms",
      label: `${item.bathrooms} bathroom${n === 1 ? "" : "s"}`,
    });
  }
  if (item.floor != null) {
    rows.push({ key: "floor", label: `Floor ${item.floor}` });
  }

  return rows;
}

export function buildListRowSecondarySpecs(item: PublicListingSummary): ListRowSpecItem[] {
  const rows: ListRowSpecItem[] = [];

  if (item.parking?.trim()) {
    rows.push({ key: "parking", label: item.parking.trim() });
  }
  if (item.furnished) {
    rows.push({ key: "furnished", label: "Furnished" });
  }

  for (const key of item.amenities) {
    if (rows.length >= MAX_SECONDARY_ITEMS) break;
    if (!(key in AMENITY_LABELS)) continue;
    rows.push({
      key: `amenity-${key}`,
      label: AMENITY_LABELS[key as Amenity],
    });
  }

  return rows;
}
