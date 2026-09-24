"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

export const MARKETPLACE_THEME_STORAGE_KEY = "nexa-marketplace-theme";

export type MarketplaceThemePreference = "light" | "dark" | "system";

type MarketplaceThemeContextValue = {
  preference: MarketplaceThemePreference;
  isDark: boolean;
  toggle: () => void;
};

const MarketplaceThemeContext = createContext<MarketplaceThemeContextValue | null>(null);
const LOCAL_THEME_EVENT = "nexa-marketplace-theme";

function readStoredPreference(): MarketplaceThemePreference {
  const raw = window.localStorage.getItem(MARKETPLACE_THEME_STORAGE_KEY);
  if (raw === "light" || raw === "dark" || raw === "system") return raw;
  return "system";
}

function subscribePreference(onStoreChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === MARKETPLACE_THEME_STORAGE_KEY) onStoreChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(LOCAL_THEME_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(LOCAL_THEME_EVENT, onStoreChange);
  };
}

function subscribeSystemDark(onStoreChange: () => void) {
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener("change", onStoreChange);
  return () => mq.removeEventListener("change", onStoreChange);
}

function useIsClient() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

export function MarketplaceThemeProvider({
  frauncesClass,
  children,
}: {
  frauncesClass: string;
  children: ReactNode;
}) {
  const mounted = useIsClient();
  const preference = useSyncExternalStore(
    subscribePreference,
    readStoredPreference,
    () => "system" as MarketplaceThemePreference,
  );
  const systemDark = useSyncExternalStore(
    subscribeSystemDark,
    () => window.matchMedia("(prefers-color-scheme: dark)").matches,
    () => false,
  );

  const isDark =
    mounted && (preference === "dark" ? true : preference === "light" ? false : systemDark);

  const toggle = useCallback(() => {
    const currentlyDark =
      preference === "dark" ? true : preference === "light" ? false : systemDark;
    const next: MarketplaceThemePreference = currentlyDark ? "light" : "dark";
    window.localStorage.setItem(MARKETPLACE_THEME_STORAGE_KEY, next);
    window.dispatchEvent(new Event(LOCAL_THEME_EVENT));
  }, [preference, systemDark]);

  const value = useMemo(
    () => ({ preference, isDark, toggle }),
    [preference, isDark, toggle],
  );

  return (
    <MarketplaceThemeContext.Provider value={value}>
      <div
        className={`marketplace-theme ${frauncesClass} min-h-dvh bg-background text-foreground transition-colors duration-200${isDark ? " dark" : ""}`}
      >
        {children}
      </div>
    </MarketplaceThemeContext.Provider>
  );
}

export function useMarketplaceTheme(): MarketplaceThemeContextValue {
  const ctx = useContext(MarketplaceThemeContext);
  if (!ctx) {
    throw new Error("useMarketplaceTheme must be used within MarketplaceThemeProvider");
  }
  return ctx;
}
