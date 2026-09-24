import {
  Bath,
  BedDouble,
  Layers,
  Maximize2,
  Sun,
  ArrowUpFromDot,
  type LucideIcon,
} from "lucide-react";

import type { PublicListingDetail } from "@/lib/marketplace/queries";
import { AMENITY_LABELS, type Amenity } from "@/lib/properties/domain";

const HIGHLIGHT_AMENITY_ICONS: Partial<Record<Amenity, LucideIcon>> = {
  elevator: ArrowUpFromDot,
  balcony: Sun,
  terrace: Sun,
};

const HIGHLIGHT_AMENITY_KEYS: Amenity[] = ["elevator", "balcony", "terrace"];

export function ListingDetailSpecRow({ listing }: { listing: PublicListingDetail }) {
  const items: { icon: typeof BedDouble; label: string }[] = [];

  if (listing.bedrooms != null) {
    const n = listing.bedrooms;
    items.push({
      icon: BedDouble,
      label: `${n} room${n === 1 ? "" : "s"}`,
    });
  }
  if (listing.sizeSqm) {
    items.push({ icon: Maximize2, label: `${listing.sizeSqm} m²` });
  }
  if (listing.bathrooms) {
    const n = Number(listing.bathrooms);
    items.push({
      icon: Bath,
      label: `${listing.bathrooms} bathroom${n === 1 ? "" : "s"}`,
    });
  }
  if (listing.floor != null) {
    items.push({ icon: Layers, label: `Floor ${listing.floor}` });
  }

  const highlightAmenities = listing.amenities.filter((key): key is Amenity =>
    HIGHLIGHT_AMENITY_KEYS.includes(key as Amenity),
  );

  if (items.length === 0 && highlightAmenities.length === 0) return null;

  return (
    <div className="mt-6 space-y-3 border-y border-border py-4">
      {items.length > 0 ? (
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          {items.map(({ icon: Icon, label }) => (
            <li key={label} className="inline-flex items-center gap-2 text-[14px] font-medium text-foreground">
              <Icon className="size-[1.125rem] text-brand" aria-hidden />
              {label}
            </li>
          ))}
        </ul>
      ) : null}
      {highlightAmenities.length > 0 ? (
        <ul className="flex flex-wrap gap-x-5 gap-y-2">
          {highlightAmenities.map((key) => {
            const Icon = HIGHLIGHT_AMENITY_ICONS[key] ?? Sun;
            const label = key === "elevator" ? "Lift" : AMENITY_LABELS[key];
            return (
              <li
                key={key}
                className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground"
              >
                <Icon className="size-4 text-brand/80" aria-hidden />
                {label}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
