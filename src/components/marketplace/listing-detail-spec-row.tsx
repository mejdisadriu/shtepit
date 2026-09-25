import {
  Bath,
  BedDouble,
  Layers,
  Maximize2,
  Sun,
  ArrowUpFromDot,
  type LucideIcon,
} from "lucide-react";

import { ListingSpecBadgeList } from "@/components/marketplace/listing-spec-badge";
import type { PublicListingDetail } from "@/lib/marketplace/queries";
import { AMENITY_LABELS, type Amenity } from "@/lib/properties/domain";

const HIGHLIGHT_AMENITY_ICONS: Partial<Record<Amenity, LucideIcon>> = {
  elevator: ArrowUpFromDot,
  balcony: Sun,
  terrace: Sun,
};

const HIGHLIGHT_AMENITY_KEYS: Amenity[] = ["elevator", "balcony", "terrace"];

export function ListingDetailSpecRow({ listing }: { listing: PublicListingDetail }) {
  const primaryItems: { key: string; label: string }[] = [];

  if (listing.bedrooms != null) {
    const n = listing.bedrooms;
    primaryItems.push({
      key: "bedrooms",
      label: `${n} room${n === 1 ? "" : "s"}`,
    });
  }
  if (listing.sizeSqm) {
    primaryItems.push({ key: "size", label: `${listing.sizeSqm} m²` });
  }
  if (listing.bathrooms) {
    const n = Number(listing.bathrooms);
    primaryItems.push({
      key: "bathrooms",
      label: `${listing.bathrooms} bathroom${n === 1 ? "" : "s"}`,
    });
  }
  if (listing.floor != null) {
    primaryItems.push({ key: "floor", label: `Floor ${listing.floor}` });
  }

  const highlightAmenities = listing.amenities.filter((key): key is Amenity =>
    HIGHLIGHT_AMENITY_KEYS.includes(key as Amenity),
  );

  const amenityItems = highlightAmenities.map((key) => ({
    key: `amenity-${key}`,
    label: key === "elevator" ? "Lift" : AMENITY_LABELS[key],
  }));

  if (primaryItems.length === 0 && amenityItems.length === 0) return null;

  return (
    <div className="mt-6 space-y-3 border-y border-border/70 py-4">
      <p className="spatial-type-label">Property data</p>
      <ListingSpecBadgeList
        items={primaryItems}
        iconForKey={(key) => {
          if (key === "size") return Maximize2;
          if (key === "bathrooms") return Bath;
          if (key === "floor") return Layers;
          return BedDouble;
        }}
      />
      <ListingSpecBadgeList
        items={amenityItems}
        iconForKey={(key) => {
          const amenityKey = key.replace("amenity-", "") as Amenity;
          return HIGHLIGHT_AMENITY_ICONS[amenityKey] ?? Sun;
        }}
      />
    </div>
  );
}
