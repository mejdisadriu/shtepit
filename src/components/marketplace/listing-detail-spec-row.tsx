import { Bath, BedDouble, Layers, Maximize2 } from "lucide-react";

import type { PublicListingDetail } from "@/lib/marketplace/queries";

export function ListingDetailSpecRow({ listing }: { listing: PublicListingDetail }) {
  const items: { icon: typeof BedDouble; label: string }[] = [];

  if (listing.bedrooms != null) {
    items.push({
      icon: BedDouble,
      label: `${listing.bedrooms} bed${listing.bedrooms === 1 ? "" : "s"}`,
    });
  }
  if (listing.sizeSqm) {
    items.push({ icon: Maximize2, label: `${listing.sizeSqm} m²` });
  }
  if (listing.bathrooms) {
    items.push({
      icon: Bath,
      label: `${listing.bathrooms} bath${Number(listing.bathrooms) === 1 ? "" : "s"}`,
    });
  }
  if (listing.floor != null) {
    items.push({ icon: Layers, label: `Floor ${listing.floor}` });
  }

  if (items.length === 0) return null;

  return (
    <ul className="flex flex-wrap gap-x-6 gap-y-3 border-y border-border py-4">
      {items.map(({ icon: Icon, label }) => (
        <li key={label} className="inline-flex items-center gap-2 text-[15px] font-medium text-foreground">
          <Icon className="size-5 text-brand" aria-hidden />
          {label}
        </li>
      ))}
    </ul>
  );
}
