"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { MarketplaceModeNav } from "@/components/marketplace/spatial/marketplace-mode-nav";
import { MagneticButton } from "@/components/marketplace/spatial/magnetic-button";
import { ShtepitWordmark } from "@/components/marketplace/shtepit-wordmark";
import { MarketplaceThemeToggle } from "@/components/marketplace/theme-toggle";

export function MarketplaceSiteHeader() {
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className={`spatial-site-header sticky top-0 z-40${scrolled ? " spatial-site-header--scrolled" : ""}`}>
      <div className="spatial-site-header__float liquid-glass liquid-glass-material-smoked mx-auto flex h-[4.75rem] max-w-6xl items-center gap-2 px-3 sm:h-[5rem] sm:gap-3 sm:px-5 lg:px-7">
        <ShtepitWordmark />
        <div className="flex min-w-0 flex-1 justify-center px-1 sm:px-2">
          <MarketplaceModeNav />
        </div>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <MarketplaceThemeToggle />
          <MagneticButton
            type="button"
            className="brand-glow-button hidden h-9 rounded-full bg-brand px-3 text-[12px] font-semibold text-brand-foreground hover:bg-brand-hover sm:inline-flex sm:px-4 sm:text-[13px]"
            onClick={() => router.push("/sign-in")}
          >
            Agency sign in
          </MagneticButton>
          <MagneticButton
            type="button"
            className="brand-glow-button inline-flex h-9 rounded-full bg-brand px-2.5 text-[11px] font-semibold text-brand-foreground hover:bg-brand-hover sm:hidden"
            onClick={() => router.push("/sign-in")}
            aria-label="Agency sign in"
          >
            Sign in
          </MagneticButton>
        </div>
      </div>
    </header>
  );
}
