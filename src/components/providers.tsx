"use client";

import { MarketplaceFavoritesProvider } from "@/components/marketplace/marketplace-favorites-provider";
import { MarketplaceLocaleProvider } from "@/components/marketplace/marketplace-locale-provider";
import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";
import type { ReactNode } from "react";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <MarketplaceLocaleProvider>
        <MarketplaceFavoritesProvider>
        {children}
        <Toaster
          position="bottom-right"
          toastOptions={{
            classNames: {
              toast:
                "!rounded-[var(--radius-lg)] !border !border-border !bg-surface !text-foreground !shadow-overlay",
              description: "!text-muted-foreground",
            },
          }}
        />
        </MarketplaceFavoritesProvider>
      </MarketplaceLocaleProvider>
    </ThemeProvider>
  );
}
