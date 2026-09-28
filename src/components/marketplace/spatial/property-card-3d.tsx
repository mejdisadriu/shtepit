"use client";

import { useRouter } from "next/navigation";
import { useCallback, type CSSProperties, type MouseEvent } from "react";

import { ListingPrice } from "@/components/marketplace/listing-price";
import { ListingCardPhotoCarousel } from "@/components/marketplace/listing-card-photo-carousel";
import { ListingLocationPill } from "@/components/marketplace/listing-location-pill";
import { ListingWhatsAppPill } from "@/components/marketplace/listing-whatsapp-pill";
import { MarketplaceFavoriteControl } from "@/components/marketplace/marketplace-favorite-control";
import { ListingSpecBadgeList } from "@/components/marketplace/listing-spec-badge";
import { useMarketplaceLocale } from "@/components/marketplace/marketplace-locale-provider";
import { useReducedMotion } from "@/components/marketplace/spatial/use-reduced-motion";
import { buildListRowPrimarySpecs } from "@/lib/marketplace/list-row-specs";
import { getMarketplaceAppOrigin } from "@/lib/marketplace/app-origin";
import {
  formatListingDisplayTitle,
  formatListingLocationLine,
} from "@/lib/marketplace/listing-presentation";
import { buildListingWhatsAppHrefForListing } from "@/lib/marketplace/whatsapp-inquiry";
import type { PublicListingSummary } from "@/lib/marketplace/queries";
import { shouldIgnoreListingSurfaceClick } from "@/components/marketplace/listing-click-navigate";
import {
  navigateWithListingMorph,
  storeListingMorph,
} from "@/lib/marketplace/spatial/listing-morph";
import {
  formatPropertyPrice,
  TRANSACTION_LABELS,
  type TransactionType,
} from "@/lib/properties/domain";
import { ArrowUpRight, Bath, BedDouble, Maximize2, Layers } from "lucide-react";
import { cn } from "@/lib/utils";

const CARD_ICONS = {
  bedrooms: BedDouble,
  size: Maximize2,
  bathrooms: Bath,
  floor: Layers,
} as const;

function ListingMediaPlaceholder({ label }: { label: string }) {
  return (
    <div className="shtepit-card__placeholder" aria-hidden>
      <div className="shtepit-card__placeholder-lines" />
      <p className="shtepit-card__placeholder-copy">{label}</p>
    </div>
  );
}

export function PropertyCard3D({
  item,
  layout = "default",
}: {
  item: PublicListingSummary;
  layout?: "default" | "feature";
}) {
  const reduced = useReducedMotion();
  const router = useRouter();
  const { t } = useMarketplaceLocale();

  const price = formatPropertyPrice(item.price, item.currency) ?? "Price on request";
  const title = formatListingDisplayTitle(item);
  const locationLine = formatListingLocationLine(item);
  const transactionLabel =
    item.transactionType === "sale"
      ? t.nav.buy
      : item.transactionType === "rent"
        ? t.nav.rent
        : (TRANSACTION_LABELS[item.transactionType as TransactionType] ?? item.transactionType);
  const isSale = item.transactionType === "sale";
  const primarySpecs = buildListRowPrimarySpecs(item).slice(0, 3);
  const photoUrls =
    item.thumbUrls.length > 0
      ? item.thumbUrls
      : item.coverImageUrl
        ? [item.coverImageUrl]
        : [];

  const whatsappHref = buildListingWhatsAppHrefForListing(item, getMarketplaceAppOrigin());

  const href = `/marketplace/${item.id}`;
  const viewName = `listing-${item.id}`;

  const openListing = useCallback(
    (event: MouseEvent<HTMLElement>) => {
      if (event.defaultPrevented) return;
      if (shouldIgnoreListingSurfaceClick(event.target)) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      storeListingMorph({
        id: item.id,
        imageUrl: item.coverImageUrl,
        price,
        location: locationLine,
        title,
      });
      navigateWithListingMorph(href, () => router.push(href));
    },
    [href, item.coverImageUrl, item.id, locationLine, price, router, title],
  );

  return (
    <article
      className={cn(
        "shtepit-property-card group",
        layout === "feature" && "shtepit-property-card--feature",
        reduced && "shtepit-property-card--reduced-motion",
      )}
    >
      <div
        className="shtepit-property-card__shell shtepit-listing-hover-frame flex h-full cursor-pointer flex-col overflow-hidden rounded-[var(--radius-lg)] bg-surface-primary"
        onClick={openListing}
      >
        <div
          className="shtepit-property-card__media relative aspect-[4/3] shrink-0"
          style={{ viewTransitionName: viewName } as CSSProperties}
        >
          {photoUrls.length > 0 ? (
            <ListingCardPhotoCarousel
              urls={photoUrls}
              imageCount={item.imageCount}
              title={title}
              className="absolute inset-0"
            />
          ) : (
            <ListingMediaPlaceholder label={t.listing.photosSoon} />
          )}
          <div className="shtepit-property-card__scrim pointer-events-none" aria-hidden />
          <span
            className={cn(
              "shtepit-property-card__badge pointer-events-none",
              isSale ? "shtepit-property-card__badge--sale" : "shtepit-property-card__badge--rent",
            )}
          >
            {transactionLabel}
          </span>
          <MarketplaceFavoriteControl listingId={item.id} variant="icon" />
        </div>

        <div className="shtepit-property-card__body-link flex flex-1 flex-col">
          <div className="shtepit-property-card__body">
            <div className="shtepit-property-card__price-row flex flex-wrap items-center gap-2">
              <ListingPrice className="shtepit-property-card__price tabular-nums">{price}</ListingPrice>
              {locationLine ? (
                <ListingLocationPill location={locationLine} compact className="min-w-0 max-w-full" />
              ) : null}
            </div>
            <h2 className="shtepit-property-card__title">{title}</h2>
            {primarySpecs.length > 0 ? (
              <ListingSpecBadgeList
                items={primarySpecs}
                iconForKey={(key) => CARD_ICONS[key as keyof typeof CARD_ICONS] ?? BedDouble}
                variant="inline"
              />
            ) : null}
            {whatsappHref ? (
              <div className="shtepit-property-card__browse-actions pt-2">
                <ListingWhatsAppPill href={whatsappHref} />
              </div>
            ) : null}
            <p className="shtepit-property-card__cta" aria-hidden={false}>
              {t.listing.viewProperty}
              <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}
