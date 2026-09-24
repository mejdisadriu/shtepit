import Link from "next/link";
import { Fraunces } from "next/font/google";
import type { ReactNode } from "react";

import { MarketplaceCopyright } from "@/components/marketplace/marketplace-footer";
import { MarketplaceThemeProvider } from "@/components/marketplace/marketplace-theme-provider";
import { MarketplaceThemeToggle } from "@/components/marketplace/theme-toggle";
import "./marketplace-theme.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

export default function MarketplaceLayout({ children }: { children: ReactNode }) {
  return (
    <MarketplaceThemeProvider frauncesClass={fraunces.variable}>
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link href="/marketplace" className="group flex min-w-0 flex-col gap-0.5">
            <span className="font-display text-lg font-semibold tracking-[-0.03em] text-foreground">
              NEXA Marketplace
            </span>
            <span className="hidden text-[11px] text-muted-foreground sm:block">
              Trusted agency listings
            </span>
          </Link>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <MarketplaceThemeToggle />
            <Link
              href="/sign-in"
              className="rounded-full border border-border bg-surface px-3 py-2 text-[12px] font-medium text-foreground transition hover:border-border-strong sm:px-4 sm:text-[13px]"
            >
              Agency sign in
            </Link>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">{children}</main>
      <footer className="border-t border-border bg-surface">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p className="text-[13px] text-muted-foreground">Listings from participating real estate agencies.</p>
          <MarketplaceCopyright />
        </div>
      </footer>
    </MarketplaceThemeProvider>
  );
}
