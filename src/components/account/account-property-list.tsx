import Link from "next/link";
import { ImageIcon } from "lucide-react";

import { AccountPropertyRowActions } from "@/components/account/account-property-row-actions";
import { Badge } from "@/components/ui/badge";
import {
  formatPropertyPrice,
  TRANSACTION_LABELS,
} from "@/lib/properties/domain";
import type { PrivateListingRow } from "@/lib/private-seller/queries";

function statusBadge(row: PrivateListingRow) {
  if (!row.emailVerified) {
    return (
      <Badge tone="warning" className="border border-amber-500/50 shadow-sm">
        Pending verification
      </Badge>
    );
  }
  switch (row.displayStatus) {
    case "live":
      return (
        <Badge tone="success" className="shadow-sm">
          Live
        </Badge>
      );
    case "closed":
      return (
        <Badge tone="neutral" className="shadow-sm">
          Sold / rented
        </Badge>
      );
    default:
      return (
        <Badge tone="outline" className="bg-background/80 shadow-sm backdrop-blur-sm">
          Draft
        </Badge>
      );
  }
}

function metaLine(row: PrivateListingRow) {
  const parts: string[] = [TRANSACTION_LABELS[row.transactionType]];
  if (row.city) parts.push(row.city);
  const price = row.price ? formatPropertyPrice(row.price, row.currency) ?? row.price : null;
  if (price) parts.push(price);
  return parts.join(" · ");
}

export function AccountPropertyList({ items }: { items: PrivateListingRow[] }) {
  if (items.length === 0) {
    return (
      <div className="account-listing-empty">
        <p className="account-listing-empty__title">Ende pa listime</p>
        <p className="account-listing-empty__hint">
          Shto pronën të parë që të shfaqet në Shtepit.com.
        </p>
        <Link href="/account/properties/new" className="account-listing-empty__cta">
          Shto pronë
        </Link>
      </div>
    );
  }

  return (
    <ul className="account-listings">
      {items.map((row) => (
        <li key={row.id}>
          <article className="account-listing-card">
            <Link
              href={`/account/properties/${row.id}/edit`}
              className="account-listing-card__media-link"
            >
              <div className="account-listing-card__media">
                {row.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- storage URLs vary by env
                  <img
                    src={row.coverUrl}
                    alt=""
                    className="absolute inset-0 size-full object-cover"
                  />
                ) : (
                  <div className="account-listing-card__media-placeholder">
                    <ImageIcon className="size-8 opacity-50" aria-hidden />
                    <span>Pa foto</span>
                  </div>
                )}
                <div className="account-listing-card__status">{statusBadge(row)}</div>
              </div>
            </Link>

            <div className="account-listing-card__body">
              <div>
                <Link href={`/account/properties/${row.id}/edit`} className="account-listing-card__title">
                  {row.title}
                </Link>
                <p className="account-listing-card__meta mt-1">
                  <strong>{metaLine(row)}</strong>
                </p>
                {row.displayStatus === "live" ? (
                  <Link href={row.listingUrl} className="account-listing-card__view-live mt-2 inline-block">
                    Shiko në Shtepit →
                  </Link>
                ) : null}
              </div>

              <AccountPropertyRowActions
                propertyId={row.id}
                displayStatus={row.displayStatus}
                transactionType={row.transactionType}
                listingUrl={row.displayStatus === "live" ? row.listingUrl : undefined}
              />
            </div>
          </article>
        </li>
      ))}
    </ul>
  );
}
