"use client";

import {
  createContext,
  useContext,
  useMemo,
  type ReactNode,
} from "react";

/** Kept for compatibility; intro splash disabled — page loads directly. */
export const MARKETPLACE_INTRO_SESSION_KEY = "shtepit-marketplace-intro-v2";

type MarketplaceIntroContextValue = {
  chromeLocked: boolean;
  chromeRevealing: boolean;
};

const MarketplaceIntroContext = createContext<MarketplaceIntroContextValue>({
  chromeLocked: false,
  chromeRevealing: false,
});

export function useMarketplaceIntro() {
  return useContext(MarketplaceIntroContext);
}

export function MarketplaceIntroProvider({ children }: { children: ReactNode }) {
  const ctx = useMemo(
    () => ({ chromeLocked: false, chromeRevealing: false }),
    [],
  );

  return (
    <MarketplaceIntroContext.Provider value={ctx}>{children}</MarketplaceIntroContext.Provider>
  );
}

export function MarketplacePageChrome({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`marketplace-page-chrome ${className}`.trim()}>{children}</div>;
}
