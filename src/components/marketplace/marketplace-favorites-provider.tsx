"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  MARKETPLACE_FAVORITES_CHANGED_EVENT,
  readFavoriteListingIds,
  toggleFavoriteListingId,
  writeFavoriteListingIds,
} from "@/lib/marketplace/favorites";

type MarketplaceFavoritesContextValue = {
  favoriteIds: string[];
  count: number;
  isFavorite: (listingId: string) => boolean;
  toggleFavorite: (listingId: string) => boolean;
  clearFavorites: () => void;
};

const MarketplaceFavoritesContext = createContext<MarketplaceFavoritesContextValue | null>(null);

export function MarketplaceFavoritesProvider({ children }: { children: ReactNode }) {
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() =>
    typeof window !== "undefined" ? readFavoriteListingIds() : [],
  );

  const sync = useCallback(() => {
    setFavoriteIds(readFavoriteListingIds());
  }, []);

  useEffect(() => {
    window.addEventListener(MARKETPLACE_FAVORITES_CHANGED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(MARKETPLACE_FAVORITES_CHANGED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [sync]);

  const toggleFavorite = useCallback(
    (listingId: string) => {
      const saved = toggleFavoriteListingId(listingId);
      sync();
      return saved;
    },
    [sync],
  );

  const clearFavorites = useCallback(() => {
    writeFavoriteListingIds([]);
    sync();
  }, [sync]);

  const value = useMemo(
    () => ({
      favoriteIds,
      count: favoriteIds.length,
      isFavorite: (listingId: string) => favoriteIds.includes(listingId),
      toggleFavorite,
      clearFavorites,
    }),
    [favoriteIds, toggleFavorite, clearFavorites],
  );

  return (
    <MarketplaceFavoritesContext.Provider value={value}>
      {children}
    </MarketplaceFavoritesContext.Provider>
  );
}

export function useMarketplaceFavorites(): MarketplaceFavoritesContextValue {
  const ctx = useContext(MarketplaceFavoritesContext);
  if (!ctx) {
    throw new Error("useMarketplaceFavorites must be used within MarketplaceFavoritesProvider");
  }
  return ctx;
}
