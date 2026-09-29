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
        className="shtepit-theme-toggle inline-flex size-9 shrink-0 items-center justify-center rounded-full border-0 bg-transparent p-0 shadow-none"
        aria-hidden
      />
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="shtepit-theme-toggle inline-flex size-9 shrink-0 items-center justify-center rounded-full border-0 bg-transparent p-0 text-foreground/90 shadow-none transition hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
    >
      {isDark ? <Sun className="size-[18px]" aria-hidden /> : <Moon className="size-[18px]" aria-hidden />}
    </button>
  );
}
