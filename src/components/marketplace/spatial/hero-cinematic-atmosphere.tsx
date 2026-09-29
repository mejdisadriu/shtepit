"use client";

import { useEffect, useRef } from "react";

/** Minimal hero backdrop — single dark-blue field, no decorative copy or map art. */
export function HeroCinematicAtmosphere() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const hero = rootRef.current?.closest(".shtepit-hero");
    if (!hero || !(hero instanceof HTMLElement)) return;
    hero.classList.add("shtepit-hero--cinematic-ready");
  }, []);

  return (
    <div ref={rootRef} className="shtepit-cinematic-layers shtepit-cinematic-layers--minimal" aria-hidden>
      <div className="shtepit-cinematic-layers__base" />
    </div>
  );
}
