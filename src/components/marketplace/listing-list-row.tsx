import Link from "next/link";
import { Bath, BedDouble, Layers, Maximize2 } from "lucide-react";

import type { PublicListingSummary } from "@/lib/marketplace/queries";
import {
  formatPropertyPrice,
  PROPERTY_TYPE_LABELS,
  TRANSACTION_LABELS,
  type PropertyType,
  type TransactionType,
} from "@/lib/properties/domain";

function listingLocation(item: PublicListingSummary): string {
  return [item.neighborhood, item.city].filter(Boolean).join(", ") || "Location on request";
}

function PhotoPlaceholder() {
  return (
    <div
      className="flex size-full flex-col items-center justify-center gap-1.5 bg-[linear-gradient(145deg,var(--muted)_0%,var(--subtle)_100%)] text-muted-foreground"
      aria-hidden
    >
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" className="opacity-40">
        <path
          d="M4 20h16M6 20V9l6-5 6 5v11M10 20v-6h4v6"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="text-[10px] font-medium uppercase tracking-wide">Photos coming soon</span>
    </div>
  );
}

export function MarketplaceListingListRow({ item }: { item: PublicListingSummary }) {
  const price = formatPropertyPrice(item.price, item.currency) ?? "Price on request";
  const location = listingLocation(item);
  const transaction = TRANSACTION_LABELS[item.transactionType as TransactionType] ?? item.transactionType;
  const propertyType =
    item.propertyType && item.propertyType in PROPERTY_TYPE_LABELS
      ? PROPERTY_TYPE_LABELS[item.propertyType as PropertyType]
      : null;

  const mainUrl = item.thumbUrls[0] ?? null;
  const extraThumbs = item.thumbUrls.slice(1, 4);
  const showAgency = item.agency.showName && item.agency.name;

  return (
    <article className="overflow-hidden rounded-[var(--radius-xl)] border border-border bg-surface shadow-subtle transition hover:border-border-strong hover:shadow-raised">
      <div className="flex flex-col sm:flex-row">
        <div className="relative shrink-0 sm:w-[10.5rem] md:w-[12.5rem]">
          <div className="relative aspect-[4/3] overflow-hidden bg-muted sm:aspect-auto sm:h-full sm:min-h-[9.5rem]">
            {mainUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={mainUrl} alt="" className="size-full object-cover" />
            ) : (
              <PhotoPlaceholder />
            )}
            <span className="absolute left-2 top-2 rounded-full bg-surface/95 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-foreground shadow-subtle backdrop-blur-sm">
              {transaction}
            </span>
            {item.imageCount > 1 ? (
              <span className="absolute bottom-2 right-2 rounded-md bg-foreground/80 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-background">
                1/{item.imageCount}
              </span>
            ) : null}
          </div>
          {extraThumbs.length > 0 ? (
            <div className="hidden gap-1 border-t border-border bg-muted/40 p-1.5 sm:grid sm:grid-cols-3">
              {extraThumbs.map((url) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={url}
                  src={url}
                  alt=""
                  className="aspect-[4/3] w-full rounded-[var(--radius-sm)] object-cover"
                />
              ))}
            </div>
          ) : null}
        </div>

        <div className="relative flex min-w-0 flex-1 flex-col gap-2 p-4 sm:p-5">
          {showAgency ? (
            <div className="flex items-center justify-end gap-2 sm:absolute sm:right-5 sm:top-5">
              {item.agency.showLogo && item.agency.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.agency.logo}
                  alt=""
                  className="size-7 rounded-md border border-border object-cover"
                />
              ) : (
                <span className="flex size-7 items-center justify-center rounded-md bg-brand-subtle text-[11px] font-bold text-brand">
                  {item.agency.name!.slice(0, 1).toUpperCase()}
                </span>
              )}
              <span className="max-w-[8rem] truncate text-[12px] text-muted-foreground sm:max-w-[10rem]">
                {item.agency.name}
              </span>
            </div>
          ) : null}

          <div className={showAgency ? "sm:pr-32" : undefined}>
            <p className="font-display text-[1.5rem] font-semibold leading-none tracking-[-0.02em] text-foreground sm:text-[1.65rem]">
              {price}
            </p>
            <h2 className="mt-2 text-[16px] font-semibold leading-snug text-foreground">{item.title}</h2>
            <p className="mt-0.5 text-[13px] text-muted-foreground">{location}</p>
          </div>

          <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-foreground/90">
            {item.bedrooms != null ? (
              <li className="inline-flex items-center gap-1.5">
                <BedDouble className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <span>
                  {item.bedrooms} bed{item.bedrooms === 1 ? "" : "s"}
                </span>
              </li>
            ) : null}
            {item.sizeSqm ? (
              <li className="inline-flex items-center gap-1.5">
                <Maximize2 className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <span>{item.sizeSqm} m²</span>
              </li>
            ) : null}
            {item.bathrooms ? (
              <li className="inline-flex items-center gap-1.5">
                <Bath className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <span>
                  {item.bathrooms} bath{Number(item.bathrooms) === 1 ? "" : "s"}
                </span>
              </li>
            ) : null}
            {item.floor != null ? (
              <li className="inline-flex items-center gap-1.5">
                <Layers className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <span>Floor {item.floor}</span>
              </li>
            ) : null}
            {propertyType ? (
              <li className="text-[12px] font-medium text-muted-foreground">{propertyType}</li>
            ) : null}
          </ul>

          {item.description?.trim() ? (
            <p className="line-clamp-3 text-[13px] leading-relaxed text-muted-foreground">
              {item.description.trim()}
            </p>
          ) : null}

          <div className="mt-auto pt-2">
            <Link
              href={`/marketplace/${item.id}`}
              className="inline-flex h-10 items-center justify-center rounded-[var(--radius-md)] bg-brand px-4 text-[13px] font-semibold text-brand-foreground transition hover:bg-brand-hover"
            >
              View listing
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
