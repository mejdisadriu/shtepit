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

import { ListingPrice } from "@/components/marketplace/listing-price";
import { ListingListRowClickSurface } from "@/components/marketplace/listing-list-row-click-surface";
import { ListingListRowActions } from "@/components/marketplace/listing-list-row-actions";
import { ListingLocationPill } from "@/components/marketplace/listing-location-pill";
import { ListingListRowPhotos } from "@/components/marketplace/listing-list-row-photos";
import { MarketplaceFavoriteControl } from "@/components/marketplace/marketplace-favorite-control";
import { ListingSpecBadgeList } from "@/components/marketplace/listing-spec-badge";
import { ListingListRowSpatialShell } from "@/components/marketplace/spatial/listing-list-row-spatial";
import { getMarketplaceAppOrigin } from "@/lib/marketplace/app-origin";
import { getMarketplaceMessages } from "@/lib/i18n/marketplace-messages";
import { DEFAULT_MARKETPLACE_LOCALE } from "@/lib/i18n/marketplace-locale";
import { buildListingWhatsAppHrefForListing } from "@/lib/marketplace/whatsapp-inquiry";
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

function secondaryIcon(key: string): LucideIcon {
  if (key === "parking") return Car;
  if (key === "furnished") return Sofa;
  if (key.startsWith("amenity-elevator")) return ArrowUpFromDot;
  if (key.startsWith("amenity-")) return Sun;
  return Sun;
}

function listingLocation(item: PublicListingSummary): string | null {
  const line = [item.neighborhood, item.city].filter(Boolean).join(", ");
  return line || null;
}

export function MarketplaceListingListRow({ item }: { item: PublicListingSummary }) {
  const copy = getMarketplaceMessages(DEFAULT_MARKETPLACE_LOCALE);
  const price = formatPropertyPrice(item.price, item.currency) ?? "Price on request";
  const location = listingLocation(item);
  const showAgency = Boolean(item.agency.showName && item.agency.name?.trim());
  const publisherLabel = showAgency
    ? copy.listingDetail.agencyLabel
    : copy.listingDetail.privateLabel;
  const publisherName = showAgency
    ? item.agency.name!.trim()
    : copy.listingDetail.privateMember;
  const primarySpecs = buildListRowPrimarySpecs(item);
  const secondarySpecs = buildListRowSecondarySpecs(item);
  const whatsappHref = buildListingWhatsAppHrefForListing(item, getMarketplaceAppOrigin());

  return (
    <ListingListRowSpatialShell>
      <ListingListRowClickSurface
        propertyId={item.id}
        className="shtepit-list-row liquid-glass liquid-glass-depth-3 liquid-glass--solid relative flex cursor-pointer flex-col overflow-hidden sm:flex-row"
      >
        <div className="liquid-glass__edge" aria-hidden />
        <div className="liquid-glass__reflection" aria-hidden />
        <div className="liquid-glass__sheen" aria-hidden />

        <div className="shtepit-list-row__media-stack w-full shrink-0 sm:w-[min(42%,20rem)] sm:max-w-[320px]">
          <div className="shtepit-list-row__media relative min-h-[12rem] flex-1 sm:min-h-[220px]">
            <ListingListRowPhotos
              thumbUrls={item.thumbUrls}
              imageCount={item.imageCount}
              title={item.title}
            />
            <MarketplaceFavoriteControl listingId={item.id} variant="icon" />
          </div>
        </div>

        <div className="shtepit-list-row__body flex min-w-0 flex-1 flex-col gap-2.5 p-4 sm:p-5 sm:pl-6">
          <div className="shtepit-list-row__meta-row flex w-full flex-wrap items-start gap-3 gap-y-2">
            <ListingPrice className="shtepit-list-row__price shrink-0 tabular-nums">{price}</ListingPrice>
            {location ? (
              <div className="shtepit-list-row__location-slot flex min-w-0 flex-1 justify-center px-1">
                <ListingLocationPill location={location} compact className="max-w-full" />
              </div>
            ) : (
              <div className="min-w-0 flex-1" aria-hidden />
            )}
            <div className="shtepit-list-row__publisher ml-auto flex max-w-[52%] shrink-0 items-center justify-end gap-2.5 sm:max-w-none">
              {showAgency && item.agency.showLogo && item.agency.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.agency.logo}
                  alt=""
                  className="size-10 shrink-0 rounded-md border border-border object-cover"
                />
              ) : (
                <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-brand-subtle font-display text-sm font-bold text-brand">
                  {publisherName.slice(0, 1).toUpperCase()}
                </span>
              )}
              <div className="min-w-0 text-right">
                <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
                  {publisherLabel}
                </p>
                <p className="truncate font-display text-[15px] font-bold text-foreground">
                  {publisherName}
                </p>
              </div>
            </div>
          </div>

          <div>
            <h2 className="text-[17px] font-bold leading-snug text-foreground">{item.title}</h2>
          </div>

          <ListingSpecBadgeList
            items={primarySpecs}
            iconForKey={(key) => PRIMARY_ICONS[key] ?? BedDouble}
          />

          <ListingSpecBadgeList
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
            <p className="line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">
              {item.description.trim()}
            </p>
          ) : null}

          <ListingListRowActions propertyId={item.id} whatsappHref={whatsappHref} />
        </div>
      </ListingListRowClickSurface>
    </ListingListRowSpatialShell>
  );
}
