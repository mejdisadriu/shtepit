"use client";

import { useCallback, useRef, type PointerEvent as ReactPointerEvent } from "react";

type GlassSpotHandlers = {
  onPointerMove: (event: ReactPointerEvent<HTMLElement>) => void;
  onPointerLeave: () => void;
};

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function setSpot(el: HTMLElement | null, xPercent: number, yPercent: number): void {
  if (!el) return;
  el.style.setProperty("--glass-px", `${xPercent}%`);
  el.style.setProperty("--glass-py", `${yPercent}%`);
  el.style.setProperty("--glass-proximity", `${Math.min(1, Math.max(0, 1 - Math.hypot(xPercent - 50, yPercent - 42) / 72))}`);
}

export function useLiquidGlassSpot<T extends HTMLElement>() {
  const ref = useRef<T>(null);

  const onPointerMove = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    if (prefersReducedMotion()) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    setSpot(el, x, y);
  }, []);

  const onPointerLeave = useCallback(() => {
    setSpot(ref.current, 50, 26);
  }, []);

  const glassHandlers: GlassSpotHandlers = { onPointerMove, onPointerLeave };

  return { ref, glassHandlers };
}
