"use client";

import Link from "next/link";

import { useMarketplaceLocale } from "@/components/marketplace/marketplace-locale-provider";
import type { MarketplaceListQuery } from "@/lib/validation/marketplace";
import { marketplaceQueryString } from "@/lib/validation/marketplace";
import { cn } from "@/lib/utils";

const FILTER_OPTIONS = [
  { transactionType: undefined as undefined | "rent" | "sale" },
  { transactionType: "rent" as const },
  { transactionType: "sale" as const },
] as const;

export function BrowseListingTypeFilter({ query }: { query: MarketplaceListQuery }) {
  const { t } = useMarketplaceLocale();
  const active = query.transactionType ?? null;

  const labels: Record<string, string> = {
    all: t.browse.filterAll,
    rent: t.nav.rent,
    sale: t.nav.buy,
  };

  return (
    <div className="shtepit-browse-type-filter" role="group" aria-label={t.browse.allListings}>
      {FILTER_OPTIONS.map(({ transactionType }) => {
        const key = transactionType ?? "all";
        const isActive =
          transactionType === undefined ? active === null : active === transactionType;
        const href = `/marketplace${marketplaceQueryString(query, {
          transactionType,
          page: 1,
        })}`;

        return (
          <Link
            key={key}
            href={href}
            className={cn(
              "shtepit-browse-type-filter__chip",
              transactionType === "rent" && "shtepit-browse-type-filter__chip--rent",
              transactionType === "sale" && "shtepit-browse-type-filter__chip--buy",
              isActive && "is-active",
            )}
            aria-current={isActive ? "true" : undefined}
          >
            {labels[key]}
          </Link>
        );
      })}
    </div>
  );
}
