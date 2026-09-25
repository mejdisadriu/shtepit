"use client";

import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { useReducedMotion } from "@/components/marketplace/spatial/use-reduced-motion";
import { ShtepitWordmark } from "@/components/marketplace/shtepit-wordmark";

/** Bump when intro timing/schema changes so returning users see an updated intro once. */
export const MARKETPLACE_INTRO_SESSION_KEY = "shtepit-marketplace-intro-v2";

const LOGO_ENTER_MS = 560;
const LOGO_HOLD_MS = 880;
const OVERLAY_EXIT_MS = 560;

type SplashPhase = "idle" | "logo" | "hold" | "exit" | "done";

function shouldLockChromeOnFirstPaint(): boolean {
  if (typeof window === "undefined") return false;
  if (window.location.pathname !== "/marketplace") return false;
  try {
    if (sessionStorage.getItem(MARKETPLACE_INTRO_SESSION_KEY) === "1") return false;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
    return true;
  } catch {
    return false;
  }
}

type MarketplaceIntroContextValue = {
  chromeLocked: boolean;
  chromeRevealing: boolean;
};

const MarketplaceIntroContext = createContext<MarketplaceIntroContextValue>({
  chromeLocked: false,
  chromeRevealing: false,
});

export function useMarketplaceIntro() {
  return useContext(MarketplaceIntroContext);
}

export function MarketplaceIntroProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const reducedMotion = useReducedMotion();
  const [phase, setPhase] = useState<SplashPhase>(() =>
    shouldLockChromeOnFirstPaint() ? "logo" : "idle",
  );
  const [chromeLocked, setChromeLocked] = useState(shouldLockChromeOnFirstPaint);
  const [chromeRevealing, setChromeRevealing] = useState(false);
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  }, []);

  const markIntroSeen = useCallback(() => {
    try {
      sessionStorage.setItem(MARKETPLACE_INTRO_SESSION_KEY, "1");
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    clearTimers();

    const boot = window.setTimeout(() => {
      setChromeRevealing(false);

      if (pathname !== "/marketplace") {
        setChromeLocked(false);
        setPhase("done");
        return;
      }

      let alreadySeen = false;
      try {
        alreadySeen = sessionStorage.getItem(MARKETPLACE_INTRO_SESSION_KEY) === "1";
      } catch {
        setChromeLocked(false);
        setPhase("done");
        return;
      }

      if (alreadySeen) {
        setChromeLocked(false);
        setPhase("done");
        return;
      }

      if (reducedMotion) {
        markIntroSeen();
        setChromeLocked(false);
        setPhase("done");
        return;
      }

      setChromeLocked(true);
      setPhase("logo");

      schedule(() => setPhase("hold"), LOGO_ENTER_MS);
      schedule(() => {
        setPhase("exit");
        setChromeRevealing(true);
        setChromeLocked(false);
      }, LOGO_ENTER_MS + LOGO_HOLD_MS);
      schedule(() => {
        markIntroSeen();
        setPhase("done");
        setChromeRevealing(false);
      }, LOGO_ENTER_MS + LOGO_HOLD_MS + OVERLAY_EXIT_MS);
    }, 0);

    timersRef.current.push(boot);

    return clearTimers;
  }, [pathname, reducedMotion, clearTimers, schedule, markIntroSeen]);

  const ctx = useMemo(
    () => ({ chromeLocked, chromeRevealing }),
    [chromeLocked, chromeRevealing],
  );

  const showSplash = pathname === "/marketplace" && phase !== "idle" && phase !== "done";

  return (
    <MarketplaceIntroContext.Provider value={ctx}>
      {children}
      {showSplash ? (
        <div
          className={`marketplace-intro-splash fixed inset-0 z-[100] flex items-center justify-center${
            phase === "exit" ? " marketplace-intro-splash--exit" : ""
          }`}
          aria-hidden
        >
          <div className="marketplace-intro-splash__spotlight" aria-hidden />
          <div
            className={
              phase === "logo" || phase === "hold"
                ? "marketplace-intro-splash__logo-wrap marketplace-intro-splash__logo-wrap--visible"
                : "marketplace-intro-splash__logo-wrap"
            }
          >
            <ShtepitWordmark variant="splash" asLink={false} />
          </div>
        </div>
      ) : null}
    </MarketplaceIntroContext.Provider>
  );
}

export function MarketplacePageChrome({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const { chromeLocked, chromeRevealing } = useMarketplaceIntro();
  const stateClass = chromeLocked
    ? "marketplace-page-chrome--locked"
    : chromeRevealing
      ? "marketplace-page-chrome--revealing"
      : "";

  return <div className={`marketplace-page-chrome ${stateClass} ${className}`.trim()}>{children}</div>;
}
