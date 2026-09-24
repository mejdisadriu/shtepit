import Link from "next/link";

import type { PublicListingSummary } from "@/lib/marketplace/queries";
import {
  formatPropertyPrice,
  PROPERTY_TYPE_LABELS,
  TRANSACTION_LABELS,
  type PropertyType,
  type TransactionType,
} from "@/lib/properties/domain";

function formatSpecs(item: PublicListingSummary): string | null {
  const parts: string[] = [];
  if (item.bedrooms != null) parts.push(`${item.bedrooms} bed${item.bedrooms === 1 ? "" : "s"}`);
  if (item.bathrooms) parts.push(`${item.bathrooms} bath${Number(item.bathrooms) === 1 ? "" : "s"}`);
  if (item.sizeSqm) parts.push(`${item.sizeSqm} m²`);
  return parts.length ? parts.join(" · ") : null;
}

export function MarketplaceListingCard({ item }: { item: PublicListingSummary }) {
  const price = formatPropertyPrice(item.price, item.currency) ?? "Price on request";
  const location = [item.neighborhood, item.city].filter(Boolean).join(", ") || "Location on request";
  const specs = formatSpecs(item);
  const transaction = TRANSACTION_LABELS[item.transactionType as TransactionType] ?? item.transactionType;
  const propertyType =
    item.propertyType && item.propertyType in PROPERTY_TYPE_LABELS
      ? PROPERTY_TYPE_LABELS[item.propertyType as PropertyType]
      : null;

  return (
    <Link
      href={`/marketplace/${item.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-[var(--radius-xl)] border border-border bg-surface shadow-subtle transition hover:border-border-strong hover:shadow-raised"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        {item.coverImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.coverImageUrl}
            alt=""
            className="size-full object-cover transition duration-500 ease-out group-hover:scale-[1.03]"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div
            className="flex size-full flex-col items-center justify-center gap-2 bg-[linear-gradient(145deg,var(--muted)_0%,var(--subtle)_100%)] text-muted-foreground"
            aria-hidden
          >
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" className="opacity-40">
              <path
                d="M4 20h16M6 20V9l6-5 6 5v11M10 20v-6h4v6"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="text-[11px] font-medium tracking-wide uppercase">Photos coming soon</span>
          </div>
        )}
        <span className="absolute left-3 top-3 rounded-full bg-surface/95 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-foreground shadow-subtle backdrop-blur-sm">
          {transaction}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4 sm:p-5">
        <p className="font-display text-[1.35rem] font-semibold leading-none tracking-[-0.02em] text-foreground">
          {price}
        </p>
        <h2 className="line-clamp-2 text-[15px] font-medium leading-snug text-foreground">{item.title}</h2>
        <p className="text-[13px] text-muted-foreground">{location}</p>
        {specs || propertyType ? (
          <p className="text-[12px] font-medium text-foreground/80">
            {[specs, propertyType].filter(Boolean).join(" · ")}
          </p>
        ) : null}

        {item.agency.showName && item.agency.name ? (
          <div className="mt-auto flex items-center gap-2 border-t border-border pt-3">
            {item.agency.showLogo && item.agency.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={item.agency.logo}
                alt=""
                className="size-7 rounded-md border border-border object-cover"
              />
            ) : (
              <span className="flex size-7 items-center justify-center rounded-md bg-brand-subtle text-[11px] font-bold text-brand">
                {item.agency.name.slice(0, 1).toUpperCase()}
              </span>
            )}
            <span className="truncate text-[12px] text-muted-foreground">{item.agency.name}</span>
          </div>
        ) : null}
      </div>
    </Link>
  );
}
