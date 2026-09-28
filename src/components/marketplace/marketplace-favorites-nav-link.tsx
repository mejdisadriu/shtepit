"use client";

import Link from "next/link";
import { Heart } from "lucide-react";

import { useMarketplaceFavorites } from "@/components/marketplace/marketplace-favorites-provider";
import { useMarketplaceLocale } from "@/components/marketplace/marketplace-locale-provider";
import { cn } from "@/lib/utils";

export function MarketplaceFavoritesNavLink({ className }: { className?: string }) {
  const { count } = useMarketplaceFavorites();
  const { t } = useMarketplaceLocale();

  return (
    <Link
      href="/marketplace/favorites"
      className={cn("shtepit-favorites-nav", className)}
      aria-label={
        count > 0 ? `${t.favorites.nav} — ${count}` : t.favorites.nav
      }
    >
      <span className="shtepit-favorites-nav__icon-wrap" aria-hidden>
        <Heart className="size-[18px]" strokeWidth={2} />
      </span>
      <span className="shtepit-favorites-nav__label">{t.favorites.nav}</span>
      {count > 0 ? (
        <span className="shtepit-favorites-nav__badge" aria-hidden>
          {count > 99 ? "99+" : count}
        </span>
      ) : null}
    </Link>
  );
}
