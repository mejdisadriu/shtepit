"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
  type RefObject,
} from "react";

import type { SpatialFieldAccent } from "@/lib/marketplace/spatial/accents";
import { SPATIAL_ACCENT_VAR } from "@/lib/marketplace/spatial/accents";

type SpatialLightContextValue = {
  setActiveAccent: (accent: SpatialFieldAccent | null) => void;
};

const SpatialLightContext = createContext<SpatialLightContextValue | null>(null);

function usePointerLightTracking(rootRef: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.matchMedia("(hover: none)").matches) return;

    let frame = 0;
    const onPointerMove = (event: PointerEvent) => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        root.style.setProperty("--spatial-x", `${(event.clientX / window.innerWidth) * 100}%`);
        root.style.setProperty("--spatial-y", `${(event.clientY / window.innerHeight) * 100}%`);
        root.style.setProperty("--spatial-x-px", `${event.clientX}px`);
        root.style.setProperty("--spatial-y-px", `${event.clientY}px`);
      });
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [rootRef]);
}

export function SpatialLightRoot({
  children,
  rootRef,
}: {
  children: ReactNode;
  rootRef: RefObject<HTMLDivElement | null>;
}) {
  usePointerLightTracking(rootRef);

  const setActiveAccent = useCallback(
    (accent: SpatialFieldAccent | null) => {
      const root = rootRef.current;
      if (!root) return;
      root.style.setProperty(
        "--spatial-accent",
        accent ? SPATIAL_ACCENT_VAR[accent] : "var(--brand)",
      );
    },
    [rootRef],
  );

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    root.style.setProperty("--spatial-accent", "var(--brand)");
    root.style.setProperty("--spatial-x", "50%");
    root.style.setProperty("--spatial-y", "35%");
  }, [rootRef]);

  const value = useMemo(() => ({ setActiveAccent }), [setActiveAccent]);

  return (
    <SpatialLightContext.Provider value={value}>
      <div className="spatial-global-light" aria-hidden />
      {children}
    </SpatialLightContext.Provider>
  );
}

export function useSpatialAccentControl() {
  const ctx = useContext(SpatialLightContext);
  if (!ctx) {
    throw new Error("useSpatialAccentControl must be used within SpatialLightRoot");
  }
  return ctx.setActiveAccent;
}

/** Optional accent registration with smooth release on blur. */
export function useSpatialAccentField(accent: SpatialFieldAccent) {
  const setActiveAccent = useSpatialAccentControl();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activate = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setActiveAccent(accent);
  }, [accent, setActiveAccent]);

  const release = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setActiveAccent(null), 120);
  }, [setActiveAccent]);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  return { activate, release };
}
