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
        className="shtepit-theme-toggle inline-flex size-[2.55rem] shrink-0 items-center justify-center rounded-[12px]"
        aria-hidden
      />
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="shtepit-theme-toggle inline-flex size-[2.55rem] shrink-0 items-center justify-center rounded-[12px] text-foreground transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
    >
      {isDark ? <Sun className="size-[18px]" aria-hidden /> : <Moon className="size-[18px]" aria-hidden />}
    </button>
  );
}
