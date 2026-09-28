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
  DEFAULT_MARKETPLACE_LOCALE,
  LEGACY_MARKETPLACE_LOCALE_COOKIE,
  LEGACY_MARKETPLACE_LOCALE_STORAGE_KEY,
  MARKETPLACE_LOCALE_COOKIE,
  MARKETPLACE_LOCALE_STORAGE_KEY,
  normalizeMarketplaceLocale,
  type MarketplaceLocale,
} from "@/lib/i18n/marketplace-locale";
import { getAppMessages, type AppMessages } from "@/lib/i18n/app-messages";
import {
  getMarketplaceMessages,
  type MarketplaceMessages,
} from "@/lib/i18n/marketplace-messages";

type MarketplaceLocaleContextValue = {
  locale: MarketplaceLocale;
  setLocale: (locale: MarketplaceLocale) => void;
  t: MarketplaceMessages;
  app: AppMessages;
};

const MarketplaceLocaleContext = createContext<MarketplaceLocaleContextValue | null>(null);

function readInitialLocale(): MarketplaceLocale {
  if (typeof window === "undefined") return DEFAULT_MARKETPLACE_LOCALE;
  try {
    const stored =
      window.localStorage.getItem(MARKETPLACE_LOCALE_STORAGE_KEY) ??
      window.localStorage.getItem(LEGACY_MARKETPLACE_LOCALE_STORAGE_KEY);
    if (stored) return normalizeMarketplaceLocale(stored);
    const cookiePattern = `(?:^|; )(?:${MARKETPLACE_LOCALE_COOKIE}|${LEGACY_MARKETPLACE_LOCALE_COOKIE})=([^;]*)`;
    const match = document.cookie.match(new RegExp(cookiePattern));
    if (match?.[1]) return normalizeMarketplaceLocale(decodeURIComponent(match[1]));
  } catch {
    /* ignore */
  }
  return DEFAULT_MARKETPLACE_LOCALE;
}

function persistLocale(locale: MarketplaceLocale): void {
  try {
    window.localStorage.setItem(MARKETPLACE_LOCALE_STORAGE_KEY, locale);
    document.cookie = `${MARKETPLACE_LOCALE_COOKIE}=${encodeURIComponent(locale)}; path=/; max-age=31536000; SameSite=Lax`;
    document.documentElement.lang = locale === "sq" ? "sq" : "en";
  } catch {
    /* ignore */
  }
}

export function MarketplaceLocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<MarketplaceLocale>(DEFAULT_MARKETPLACE_LOCALE);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      const initial = readInitialLocale();
      setLocaleState(initial);
      persistLocale(initial);
      setReady(true);
    });
  }, []);

  const setLocale = useCallback((next: MarketplaceLocale) => {
    setLocaleState(next);
    persistLocale(next);
  }, []);

  const value = useMemo(
    () => ({
      locale,
      setLocale,
      t: getMarketplaceMessages(locale),
      app: getAppMessages(locale),
    }),
    [locale, setLocale],
  );

  if (!ready) {
    return (
      <MarketplaceLocaleContext.Provider
        value={{
          locale: DEFAULT_MARKETPLACE_LOCALE,
          setLocale,
          t: getMarketplaceMessages(DEFAULT_MARKETPLACE_LOCALE),
          app: getAppMessages(DEFAULT_MARKETPLACE_LOCALE),
        }}
      >
        {children}
      </MarketplaceLocaleContext.Provider>
    );
  }

  return (
    <MarketplaceLocaleContext.Provider value={value}>{children}</MarketplaceLocaleContext.Provider>
  );
}

export function useMarketplaceLocale(): MarketplaceLocaleContextValue {
  const ctx = useContext(MarketplaceLocaleContext);
  if (!ctx) {
    throw new Error("useMarketplaceLocale must be used within MarketplaceLocaleProvider");
  }
  return ctx;
}

/** Agency app copy — same locale as marketplace. */
export function useAppLocale(): MarketplaceLocaleContextValue {
  return useMarketplaceLocale();
}
