"use client";

import Link from "next/link";
import { ImageIcon } from "lucide-react";

import { PropertyListingRowActions } from "@/components/properties/property-listing-row-actions";
import { PropertyStatusBadge } from "@/components/properties/status-badge";
import {
  formatPropertyPrice,
  TRANSACTION_LABELS,
  type PropertyStatus,
  type TransactionType,
} from "@/lib/properties/domain";
import type { PropertySummary } from "@/lib/properties/queries/properties";
import { formatDateTime } from "@/lib/utils";

export type PropertyListingGridItem = PropertySummary & { canManage: boolean };

export function PropertyListingGrid({
  orgSlug,
  items,
}: {
  orgSlug: string;
  items: PropertyListingGridItem[];
}) {
  if (items.length === 0) {
    return (
      <p className="glass-settings-inset border-dashed px-6 py-12 text-center text-[13px] text-muted-foreground">
        No properties match your filters. Create a listing to get started.
      </p>
    );
  }

  const showActionsColumn = items.some((item) => item.canManage);

  return (
    <div className="agency-property-list-wrap">
      <div className="agency-property-list-header" role="row">
        <div className="agency-property-list-header__media" aria-hidden />
        <div className="agency-property-list-header__main">
          <div className="agency-property-list-header__cols">
            <span className="agency-property-list-header__label">Titulli</span>
            <span className="agency-property-list-header__label">Oferta</span>
            <span className="agency-property-list-header__label">Agjenti</span>
          </div>
          {showActionsColumn ? (
            <div className="agency-property-list-header__actions">
              <span className="agency-property-list-header__label">Veprime</span>
            </div>
          ) : null}
        </div>
      </div>
      <ul className="agency-property-list">
      {items.map((item) => {
        const href = `/${orgSlug}/properties/${item.id}`;
        const price = formatPropertyPrice(item.price, item.currency);
        return (
          <li key={item.id}>
            <article className="agency-property-card">
              <Link href={href} className="agency-property-card__media-link">
                <div className="agency-property-card__media">
                  {item.coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.coverUrl}
                      alt=""
                      className="absolute inset-0 size-full object-cover"
                    />
                  ) : (
                    <div className="agency-property-card__media-placeholder">
                      <ImageIcon className="size-5 opacity-50" aria-hidden />
                    </div>
                  )}
                  <div className="agency-property-card__status">
                    <PropertyStatusBadge status={item.status as PropertyStatus} />
                  </div>
                </div>
              </Link>

              <div className="agency-property-card__main">
                <div className="agency-property-card__cols">
                  <div className="agency-property-card__col agency-property-card__col--title">
                    <Link href={href} className="agency-property-card__title">
                      {item.title}
                    </Link>
                  </div>
                  <div className="agency-property-card__col agency-property-card__col--deal">
                    <p className="agency-property-card__deal-line">
                      {TRANSACTION_LABELS[item.transactionType as TransactionType]}
                    </p>
                    {item.city ? (
                      <p className="agency-property-card__deal-line">{item.city}</p>
                    ) : null}
                    {price ? <p className="agency-property-card__price">{price}</p> : null}
                  </div>
                  <div className="agency-property-card__col agency-property-card__col--meta">
                    <p className="agency-property-card__agent">
                      {item.listingAgentName ?? "Pa caktuar"}
                    </p>
                    <p className="agency-property-card__date">{formatDateTime(item.updatedAt)}</p>
                  </div>
                </div>
                <PropertyListingRowActions
                  orgSlug={orgSlug}
                  propertyId={item.id}
                  status={item.status}
                  transactionType={item.transactionType}
                  canManage={item.canManage}
                />
              </div>
            </article>
          </li>
        );
      })}
      </ul>
    </div>
  );
}
