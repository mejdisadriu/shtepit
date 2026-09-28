"use client";

/** Decorative layers for `.nexa-liquid-glass` — keep content as siblings after these. */
export function LiquidGlassLayers({ className = "" }: { className?: string }) {
  return (
    <>
      <span className={`nexa-liquid-glass__layer nexa-liquid-glass__blur ${className}`.trim()} aria-hidden />
      <span className={`nexa-liquid-glass__layer nexa-liquid-glass__sheen ${className}`.trim()} aria-hidden />
      <span className={`nexa-liquid-glass__layer nexa-liquid-glass__rim ${className}`.trim()} aria-hidden />
    </>
  );
}
