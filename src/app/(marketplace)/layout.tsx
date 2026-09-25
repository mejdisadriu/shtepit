import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";

import { MarketplaceAccentSync } from "@/components/marketplace/marketplace-accent";
import {
  MarketplaceIntroProvider,
  MarketplacePageChrome,
} from "@/components/marketplace/marketplace-intro";
import { MarketplaceCopyright } from "@/components/marketplace/marketplace-footer";
import { MarketplaceThemeProvider } from "@/components/marketplace/marketplace-theme-provider";
import { MarketplaceSiteHeader } from "@/components/marketplace/spatial/marketplace-site-header";
import "./marketplace-theme.css";
import "./spatial.css";
import "./cursor-light.css";

export const metadata: Metadata = {
  title: {
    default: "Shtepit.com",
    template: "%s · Shtepit.com",
  },
};

function HeaderFallback() {
  return <header className="spatial-site-header sticky top-0 z-40 h-[4.25rem]" aria-hidden />;
}

export default function MarketplaceLayout({ children }: { children: ReactNode }) {
  return (
    <MarketplaceThemeProvider>
      <MarketplaceIntroProvider>
        <Suspense fallback={null}>
          <MarketplaceAccentSync />
        </Suspense>
        <div className="spatial-page-bg" aria-hidden />
        <MarketplacePageChrome>
          <Suspense fallback={<HeaderFallback />}>
            <MarketplaceSiteHeader />
          </Suspense>
          <main className="relative z-[1] mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
            {children}
          </main>
          <footer className="spatial-site-footer relative z-[1] border-t border-border/60">
            <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
              <p className="text-[13px] text-muted-foreground">
                Listings from participating real estate agencies.
              </p>
              <MarketplaceCopyright />
            </div>
          </footer>
        </MarketplacePageChrome>
      </MarketplaceIntroProvider>
    </MarketplaceThemeProvider>
  );
}
