"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { useReducedMotion } from "@/components/marketplace/spatial/use-reduced-motion";

/** Bump if splash timing/copy changes and you want one fresh intro per session schema. */
export const MARKETPLACE_INTRO_SESSION_KEY = "shtepit-marketplace-intro-v1";

const ENTER_MS = 480;
const HOLD_MS = 720;
const EXIT_MS = 420;

type SplashPhase = "hidden" | "enter" | "hold" | "exit";

export function MarketplaceIntroSplash() {
  const pathname = usePathname();
  const reducedMotion = useReducedMotion();
  const [phase, setPhase] = useState<SplashPhase>("hidden");

  useEffect(() => {
    if (pathname !== "/marketplace") return;

    let alreadySeen = false;
    try {
      alreadySeen = sessionStorage.getItem(MARKETPLACE_INTRO_SESSION_KEY) === "1";
    } catch {
      return;
    }

    if (alreadySeen) return;

    try {
      sessionStorage.setItem(MARKETPLACE_INTRO_SESSION_KEY, "1");
    } catch {
      return;
    }

    if (reducedMotion) return;

    const enterTimer = window.setTimeout(() => setPhase("enter"), 0);
    const holdTimer = window.setTimeout(() => setPhase("hold"), ENTER_MS);
    const exitTimer = window.setTimeout(() => setPhase("exit"), ENTER_MS + HOLD_MS);
    const hideTimer = window.setTimeout(() => setPhase("hidden"), ENTER_MS + HOLD_MS + EXIT_MS);

    return () => {
      window.clearTimeout(enterTimer);
      window.clearTimeout(holdTimer);
      window.clearTimeout(exitTimer);
      window.clearTimeout(hideTimer);
    };
  }, [pathname, reducedMotion]);

  if (pathname !== "/marketplace" || phase === "hidden") return null;

  return (
    <div
      className={`marketplace-intro-splash pointer-events-none fixed inset-0 z-[100] flex items-center justify-center bg-background${
        phase === "exit" ? " marketplace-intro-splash--exit" : ""
      }`}
      aria-hidden
    >
      <Image
        src="/shtepit-logo.png"
        alt=""
        width={512}
        height={337}
        priority
        className="marketplace-intro-splash__logo h-auto w-[min(72vw,19rem)] max-w-full"
      />
    </div>
  );
}
