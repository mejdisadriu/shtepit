import type { ReactNode } from "react";

import { MarketplaceThemeProvider } from "@/components/marketplace/marketplace-theme-provider";
import { MarketplaceLocaleProvider } from "@/components/marketplace/marketplace-locale-provider";
import { ShtepitWordmark } from "@/components/marketplace/shtepit-wordmark";
import Link from "next/link";

import "@/app/(marketplace)/marketplace-theme.css";
import "@/app/(marketplace)/shtepit-home.css";

/** Sign-in / sign-up on the same visual language as the public site. */
export function ConsumerAuthShell({ children }: { children: ReactNode }) {
  return (
    <MarketplaceThemeProvider>
      <MarketplaceLocaleProvider>
        <div className="spatial-page-bg min-h-dvh" aria-hidden />
        <div className="relative z-[1] flex min-h-dvh flex-col">
          <header className="border-b border-border/60 bg-surface/80 px-4 py-4 backdrop-blur-md sm:px-6">
            <Link href="/" className="inline-flex items-center gap-2">
              <ShtepitWordmark variant="header" />
            </Link>
          </header>
          <main className="flex flex-1 flex-col justify-center px-4 py-12 sm:px-6">
            <div className="mx-auto w-full max-w-md">{children}</div>
          </main>
          <footer className="border-t border-border/60 px-4 py-6 text-center text-[12px] text-muted-foreground sm:px-6">
            <Link href="/" className="font-medium text-brand hover:underline">
              Back to Shtepit.com
            </Link>
          </footer>
        </div>
      </MarketplaceLocaleProvider>
    </MarketplaceThemeProvider>
  );
}
