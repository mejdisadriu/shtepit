import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";

import { MarketplaceAccentSync } from "@/components/marketplace/marketplace-accent";
import {
  MarketplaceIntroProvider,
  MarketplacePageChrome,
} from "@/components/marketplace/marketplace-intro";
import { MarketplaceDiscoverNav } from "@/components/marketplace/marketplace-discover-nav";
import { MarketplaceCopyright } from "@/components/marketplace/marketplace-footer";
import { MarketplaceTranslatableFooterLine } from "@/components/marketplace/marketplace-translatable-footer";
import { MarketplaceThemeProvider } from "@/components/marketplace/marketplace-theme-provider";
import { MarketplaceSiteHeaderShell } from "@/components/marketplace/spatial/marketplace-site-header-shell";
import "./marketplace-theme.css";
import "./spatial.css";
import "./cursor-light.css";
import "./shtepit-home.css";
import "./shtepit-cinematic.css";
import "./shtepit-controls.css";

export const metadata: Metadata = {
  title: {
    default: "Shtepit.com",
    template: "%s · Shtepit.com",
  },
};

function HeaderFallback() {
  return <header className="spatial-site-header sticky top-0 z-40 h-[5rem]" aria-hidden />;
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
            <MarketplaceSiteHeaderShell />
          </Suspense>
          <main className="relative z-[1] mx-auto w-full min-w-0 max-w-[90rem] overflow-x-clip px-3 py-6 sm:px-6 sm:py-10 lg:px-8">
            {children}
          </main>
          <footer className="spatial-site-footer relative z-[1] border-t border-border/60">
            <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:px-6 lg:px-8">
              <MarketplaceDiscoverNav />
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <MarketplaceTranslatableFooterLine />
                <MarketplaceCopyright />
              </div>
            </div>
          </footer>
        </MarketplacePageChrome>
      </MarketplaceIntroProvider>
    </MarketplaceThemeProvider>
  );
}
