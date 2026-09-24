"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";

import { useMarketplaceTheme } from "@/components/marketplace/marketplace-theme-provider";

function useIsClient() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

export function MarketplaceThemeToggle() {
  const { isDark, toggle } = useMarketplaceTheme();
  const mounted = useIsClient();

  if (!mounted) {
    return (
      <span
        className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-surface"
        aria-hidden
      />
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-foreground transition hover:border-border-strong hover:bg-muted"
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
    >
      {isDark ? <Sun className="size-[18px]" aria-hidden /> : <Moon className="size-[18px]" aria-hidden />}
    </button>
  );
}
