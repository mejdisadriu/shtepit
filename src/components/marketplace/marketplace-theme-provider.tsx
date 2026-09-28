"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import { marketplaceFont, marketplaceWordmarkFont } from "@/app/(marketplace)/marketplace-fonts";
import { MarketplaceAccentOverrideProvider } from "@/components/marketplace/marketplace-accent";
import { MarketplaceRootRefProvider } from "@/components/marketplace/marketplace-root-ref";
import { SpatialLightRoot } from "@/components/marketplace/spatial/spatial-light-context";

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
  if (typeof window === "undefined") return "system";
  const raw = window.localStorage.getItem(MARKETPLACE_THEME_STORAGE_KEY);
  if (raw === "light" || raw === "dark" || raw === "system") return raw;
  return "system";
}

function subscribePreference(onStoreChange: () => void) {
  if (typeof window === "undefined") return () => {};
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
  if (typeof window === "undefined") return () => {};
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

export function MarketplaceThemeProvider({ children }: { children: ReactNode }) {
  const mounted = useIsClient();
  const rootRef = useRef<HTMLDivElement>(null);
  const preference = useSyncExternalStore(
    subscribePreference,
    readStoredPreference,
    () => "system" as MarketplaceThemePreference,
  );
  const systemDark = useSyncExternalStore(
    subscribeSystemDark,
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches,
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
      <MarketplaceRootRefProvider rootRef={rootRef}>
        <MarketplaceAccentOverrideProvider>
          <div
            ref={rootRef}
            data-marketplace-mode="rent"
            className={`${marketplaceFont.variable} ${marketplaceWordmarkFont.variable} marketplace-theme shtepit-home spatial-root min-h-dvh max-w-full overflow-x-clip bg-background font-sans text-foreground transition-colors duration-200${isDark ? " dark" : ""}`}
          >
            <SpatialLightRoot rootRef={rootRef}>{children}</SpatialLightRoot>
          </div>
        </MarketplaceAccentOverrideProvider>
      </MarketplaceRootRefProvider>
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
