import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { resolveKosovoCity } from "@/lib/geo/kosovo-cities";
import type { PopularMarketplaceLocation } from "@/lib/marketplace/queries";
import { marketplaceListQuerySchema, marketplaceQueryString } from "@/lib/validation/marketplace";

export function MarketplacePopularSearches({
  locations,
}: {
  locations: PopularMarketplaceLocation[];
}) {
  if (locations.length === 0) return null;

  return (
    <section className="shtepit-section">
      <div className="shtepit-section__intro">
        <h2 className="shtepit-section__title">Explore where people are looking</h2>
        <p className="shtepit-section__lede">
          Destination-led browse — each area opens live listings from participating agencies.
        </p>
      </div>
      <ul className="shtepit-destination-grid">
        {locations.map((loc) => {
          const cityQuery = resolveKosovoCity(loc.city);
          if (!cityQuery) return null;
          return (
          <li key={loc.city}>
            <Link
              href={`/${marketplaceQueryString(
                marketplaceListQuerySchema.parse({ city: cityQuery }),
              )}`}
              className="shtepit-destination-card group"
            >
              <span className="shtepit-destination-card__city">{loc.city.toUpperCase()}</span>
              <span className="shtepit-destination-card__meta">
                <span className="shtepit-destination-card__count">
                  {loc.listingCount} {loc.listingCount === 1 ? "listing" : "listings"}
                </span>
                <ArrowUpRight
                  className="shtepit-destination-card__arrow size-4 opacity-0 transition group-hover:opacity-100"
                  aria-hidden
                />
              </span>
            </Link>
          </li>
          );
        })}
      </ul>
    </section>
  );
}
