"use client";

import {
  createContext,
  useContext,
  type ReactNode,
  type RefObject,
} from "react";

const MarketplaceRootRefContext =
  createContext<RefObject<HTMLDivElement | null> | null>(null);

export function MarketplaceRootRefProvider({
  rootRef,
  children,
}: {
  rootRef: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}) {
  return (
    <MarketplaceRootRefContext.Provider value={rootRef}>{children}</MarketplaceRootRefContext.Provider>
  );
}

export function useMarketplaceRootRef() {
  return useContext(MarketplaceRootRefContext);
}
