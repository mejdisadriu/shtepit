"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { PropertyCard3D } from "@/components/marketplace/spatial/property-card-3d";
import { useMarketplaceFavorites } from "@/components/marketplace/marketplace-favorites-provider";
import { useMarketplaceLocale } from "@/components/marketplace/marketplace-locale-provider";
import type { PublicListingSummary } from "@/lib/marketplace/queries";

export function MarketplaceFavoritesPage() {
  const { favoriteIds } = useMarketplaceFavorites();
  const { t } = useMarketplaceLocale();
  const [items, setItems] = useState<PublicListingSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (favoriteIds.length === 0) {
        setItems([]);
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const res = await fetch(
          `/api/marketplace/favorites/batch?ids=${encodeURIComponent(favoriteIds.join(","))}`,
        );
        if (!res.ok) throw new Error("fetch failed");
        const data = (await res.json()) as { items: PublicListingSummary[] };
        if (!cancelled) {
          const order = new Map(favoriteIds.map((id, i) => [id, i]));
          setItems(
            [...data.items].sort(
              (a, b) => (order.get(a.id) ?? 999) - (order.get(b.id) ?? 999),
            ),
          );
        }
      } catch {
        if (!cancelled) setItems([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [favoriteIds]);

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="shtepit-type-section font-display text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
          {t.favorites.pageTitle}
        </h1>
        <p className="text-[15px] text-muted-foreground">{t.favorites.pageSubtitle}</p>
      </header>

      {loading ? (
        <p className="text-[14px] text-muted-foreground">{t.favorites.loading}</p>
      ) : favoriteIds.length === 0 ? (
        <div className="shtepit-surface-panel rounded-[var(--radius-xl)] p-8 text-center">
          <p className="text-[15px] text-muted-foreground">{t.favorites.empty}</p>
          <Link href="/marketplace" className="shtepit-btn shtepit-btn--primary mt-5 inline-flex">
            {t.favorites.browseCta}
          </Link>
        </div>
      ) : items.length === 0 ? (
        <p className="text-[14px] text-muted-foreground">{t.favorites.unavailable}</p>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <li key={item.id}>
              <PropertyCard3D item={item} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
