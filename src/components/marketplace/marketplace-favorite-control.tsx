"use client";

import { Heart } from "lucide-react";

import { useMarketplaceLocale } from "@/components/marketplace/marketplace-locale-provider";
import { useMarketplaceFavorites } from "@/components/marketplace/marketplace-favorites-provider";
import { cn } from "@/lib/utils";

export function MarketplaceFavoriteControl({
  listingId,
  variant = "icon",
  className,
  onToggle,
}: {
  listingId: string;
  variant?: "icon" | "pill";
  className?: string;
  onToggle?: (saved: boolean) => void;
}) {
  const { isFavorite, toggleFavorite } = useMarketplaceFavorites();
  const { t } = useMarketplaceLocale();
  const saved = isFavorite(listingId);

  const label = saved ? t.favorites.removeAria : t.favorites.saveAria;
  const text = saved ? t.favorites.saved : t.favorites.save;

  return (
    <button
      type="button"
      className={cn(
        "shtepit-favorite-control",
        variant === "icon" && "shtepit-favorite-control--icon",
        variant === "pill" && "shtepit-favorite-control--pill",
        saved && "is-saved",
        className,
      )}
      aria-label={label}
      aria-pressed={saved}
      onClick={(event) => {
        event.stopPropagation();
        const next = toggleFavorite(listingId);
        onToggle?.(next);
      }}
    >
      <Heart
        className={cn("shtepit-favorite-control__heart", saved && "is-filled")}
        strokeWidth={2}
        fill={saved ? "currentColor" : "none"}
        aria-hidden
      />
      {variant === "pill" ? (
        <span className="shtepit-favorite-control__label">{text}</span>
      ) : null}
    </button>
  );
}
