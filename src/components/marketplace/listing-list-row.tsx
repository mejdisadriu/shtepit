import {
  ArrowUpFromDot,
  Bath,
  BedDouble,
  Car,
  Layers,
  Maximize2,
  Sofa,
  Sun,
  type LucideIcon,
} from "lucide-react";

import { ListingListRowActions } from "@/components/marketplace/listing-list-row-actions";
import { ListingListRowPhotos } from "@/components/marketplace/listing-list-row-photos";
import type { PublicListingSummary } from "@/lib/marketplace/queries";
import {
  buildListRowPrimarySpecs,
  buildListRowSecondarySpecs,
} from "@/lib/marketplace/list-row-specs";
import { AMENITY_LABELS, formatPropertyPrice, type Amenity } from "@/lib/properties/domain";

const PRIMARY_ICONS: Record<string, LucideIcon> = {
  bedrooms: BedDouble,
  size: Maximize2,
  bathrooms: Bath,
  floor: Layers,
};

const SECONDARY_ICONS: Record<string, LucideIcon> = {
  parking: Car,
  furnished: Sofa,
};

function secondaryIcon(key: string): LucideIcon {
  if (key in SECONDARY_ICONS) return SECONDARY_ICONS[key]!;
  if (key.startsWith("amenity-elevator")) return ArrowUpFromDot;
  if (key.startsWith("amenity-")) return Sun;
  return Sun;
}

function listingLocation(item: PublicListingSummary): string | null {
  const line = [item.neighborhood, item.city].filter(Boolean).join(", ");
  return line || null;
}

function SpecRow({
  items,
  iconForKey,
}: {
  items: { key: string; label: string }[];
  iconForKey: (key: string) => LucideIcon;
}) {
  if (items.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1.5">
      {items.map(({ key, label }) => {
        const Icon = iconForKey(key);
        return (
          <li key={key} className="inline-flex items-center gap-1.5 text-[13px] text-foreground">
            <Icon className="size-4 shrink-0 text-brand" aria-hidden />
            {label}
          </li>
        );
      })}
    </ul>
  );
}

export function MarketplaceListingListRow({ item }: { item: PublicListingSummary }) {
  const price = formatPropertyPrice(item.price, item.currency) ?? "Price on request";
  const location = listingLocation(item);
  const showAgency = item.agency.showName && item.agency.name;
  const primarySpecs = buildListRowPrimarySpecs(item);
  const secondarySpecs = buildListRowSecondarySpecs(item);

  return (
    <article className="flex flex-col gap-4 py-6 sm:flex-row sm:gap-6">
      <ListingListRowPhotos thumbUrls={item.thumbUrls} imageCount={item.imageCount} title={item.title} />

      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <div className="flex flex-wrap items-start justify-between gap-3 gap-y-2">
          <p className="font-display text-[1.5rem] font-semibold leading-none tracking-[-0.02em] text-brand sm:text-[1.65rem]">
            {price}
          </p>
          {showAgency ? (
            <div className="flex max-w-[45%] items-center justify-end gap-2 sm:max-w-none">
              {item.agency.showLogo && item.agency.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.agency.logo}
                  alt=""
                  className="size-7 shrink-0 rounded-md border border-border object-cover"
                />
              ) : item.agency.showLogo ? (
                <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-brand-subtle text-[11px] font-bold text-brand">
                  {item.agency.name!.slice(0, 1).toUpperCase()}
                </span>
              ) : null}
              <span className="truncate text-[12px] text-muted-foreground">{item.agency.name}</span>
            </div>
          ) : null}
        </div>

        <div>
          <h2 className="text-[16px] font-semibold leading-snug text-foreground">{item.title}</h2>
          {location ? <p className="mt-0.5 text-[13px] text-muted-foreground">{location}</p> : null}
        </div>

        <SpecRow items={primarySpecs} iconForKey={(key) => PRIMARY_ICONS[key] ?? BedDouble} />

        <SpecRow
          items={secondarySpecs}
          iconForKey={(key) => {
            if (key.startsWith("amenity-")) {
              const amenityKey = key.replace("amenity-", "") as Amenity;
              if (amenityKey === "elevator") return ArrowUpFromDot;
              if (amenityKey in AMENITY_LABELS) return Sun;
            }
            return secondaryIcon(key);
          }}
        />

        {item.description?.trim() ? (
          <p className="line-clamp-3 text-[13px] leading-relaxed text-muted-foreground">
            {item.description.trim()}
          </p>
        ) : null}

        <ListingListRowActions propertyId={item.id} />
      </div>
    </article>
  );
}
