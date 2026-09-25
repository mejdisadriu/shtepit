import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export type LiquidGlassDepth = 1 | 2 | 3 | 4 | 5;
export type LiquidGlassMaterial = "clear" | "frosted" | "smoked" | "architectural" | "control";

export function LiquidGlassSurface({
  children,
  className = "",
  variant = "light",
  elevated = false,
  depth = 3,
  material = "clear",
}: {
  children: ReactNode;
  className?: string;
  variant?: "light" | "dark" | "solid";
  elevated?: boolean;
  depth?: LiquidGlassDepth;
  material?: LiquidGlassMaterial;
}) {
  return (
    <div
      className={cn(
        "liquid-glass",
        `liquid-glass-depth-${depth}`,
        `liquid-glass-material-${material}`,
        variant === "dark" && "liquid-glass--dark",
        variant === "solid" && "liquid-glass--solid",
        elevated && "liquid-glass--elevated",
        className,
      )}
    >
      <div className="liquid-glass__edge" aria-hidden />
      {material !== "architectural" ? <div className="liquid-glass__specular" aria-hidden /> : null}
      <div className="liquid-glass__reflection" aria-hidden />
      <div className="liquid-glass__sheen" aria-hidden />
      {children}
    </div>
  );
}
