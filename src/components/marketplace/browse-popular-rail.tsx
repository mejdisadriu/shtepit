import Link from "next/link";
import type { CSSProperties } from "react";

import { resolveKosovoCity } from "@/lib/geo/kosovo-cities";
import type { PopularMarketplaceLocation } from "@/lib/marketplace/queries";
import {
  buildFeaturedPopularAreas,
  POPULAR_AREA_VISUALS,
} from "@/lib/marketplace/popular-area-present";
import { marketplaceListQuerySchema, marketplaceQueryString } from "@/lib/validation/marketplace";

export function MarketplacePopularRail({
  locations,
}: {
  locations: PopularMarketplaceLocation[];
}) {
  const cards = buildFeaturedPopularAreas(locations);

  return (
    <div className="shtepit-popular-rail shtepit-popular-rail--cinematic">
      <p className="shtepit-popular-rail__label">Popular areas</p>
      <ul className="shtepit-popular-rail__grid">
        {cards.map((loc) => {
          const visual = POPULAR_AREA_VISUALS[loc.visualKey];
          const cityQuery = resolveKosovoCity(loc.city);
          if (!cityQuery) return null;
          return (
          <li key={loc.visualKey}>
            <Link
              href={`/${marketplaceQueryString(
                marketplaceListQuerySchema.parse({ city: cityQuery }),
              )}`}
              className="shtepit-popular-rail__card shtepit-glass-card group block"
            >
              <span
                className="shtepit-popular-rail__card-thumb"
                style={
                  {
                    "--popular-photo": `url(${visual.photo})`,
                    ...("photoPosition" in visual && visual.photoPosition
                      ? { backgroundPosition: visual.photoPosition }
                      : {}),
                  } as CSSProperties
                }
                aria-hidden
              />
              <span className="shtepit-popular-rail__card-body">
                <span className="shtepit-popular-rail__card-title">{loc.displayCity}</span>
                <span className="shtepit-popular-rail__card-meta">
                  {loc.listingCount}{" "}
                  {loc.listingCount === 1 ? "home" : "homes"}
                </span>
              </span>
            </Link>
          </li>
          );
        })}
      </ul>
    </div>
  );
}
