import {
  Bath,
  BedDouble,
  Building2,
  Calendar,
  Car,
  Home,
  Layers,
  Maximize2,
  Sofa,
  Tag,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { buildListingFeatureRows } from "@/lib/marketplace/listing-detail";
import type { PublicListingDetail } from "@/lib/marketplace/queries";

const FEATURE_ICONS: Record<string, LucideIcon> = {
  transaction: Tag,
  propertyType: Home,
  size: Maximize2,
  bedrooms: BedDouble,
  bathrooms: Bath,
  floor: Layers,
  yearBuilt: Calendar,
  parking: Car,
  furnished: Sofa,
};

export function ListingFeaturesGrid({ listing }: { listing: PublicListingDetail }) {
  const rows = buildListingFeatureRows(listing);
  if (rows.length === 0) return null;

  return (
    <section className="space-y-4">
      <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-foreground">Features</h2>
      <dl className="grid gap-0 divide-y divide-border rounded-[var(--radius-xl)] border border-border bg-surface sm:grid-cols-2 sm:divide-y-0">
        {rows.map((row, index) => {
          const Icon = FEATURE_ICONS[row.key] ?? Building2;
          const isLeftCol = index % 2 === 0;
          return (
            <div
              key={row.key}
              className={`listing-detail-feature-row flex items-start gap-3 px-4 py-3.5 sm:border-border ${
                isLeftCol ? "sm:border-r" : ""
              } ${index < rows.length - (rows.length % 2 === 0 ? 2 : 1) ? "sm:border-b" : ""}`}
            >
              <span className="listing-feature-ring shrink-0" aria-hidden>
                <Icon className="size-[18px] stroke-[2]" />
              </span>
              <div className="min-w-0">
                <dt className="text-[12px] font-medium uppercase tracking-wide text-muted-foreground">
                  {row.label}
                </dt>
                <dd className="mt-0.5 text-[15px] font-semibold text-foreground">{row.value}</dd>
              </div>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
