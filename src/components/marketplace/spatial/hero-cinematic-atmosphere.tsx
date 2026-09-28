"use client";

import { useEffect, useRef } from "react";

export function HeroCinematicAtmosphere() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const hero = rootRef.current?.closest(".shtepit-hero");
    if (!hero || !(hero instanceof HTMLElement)) return;

    hero.classList.add("shtepit-hero--cinematic-ready");

    const onMove = (event: MouseEvent) => {
      const rect = hero.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 100;
      const y = ((event.clientY - rect.top) / rect.height) * 100;
      hero.style.setProperty("--cine-mouse-x", `${Math.max(0, Math.min(100, x))}%`);
      hero.style.setProperty("--cine-mouse-y", `${Math.max(0, Math.min(100, y))}%`);
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  return (
    <div ref={rootRef} className="shtepit-cinematic-layers" aria-hidden>
      <div className="shtepit-cinematic-layers__base" />
      <div className="shtepit-cinematic-layers__atmosphere" />
      <div className="shtepit-cinematic-layers__mountains" />
      <p className="shtepit-cinematic-layers__statement">
        <span>BEST PLACE</span>
        <span>IN EUROPE</span>
      </p>
      <div className="shtepit-cinematic-layers__cursor-light" />
      <div className="shtepit-cinematic-layers__vignette" />
      <div className="shtepit-cinematic-layers__grain" />
    </div>
  );
}
