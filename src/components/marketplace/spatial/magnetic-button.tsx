"use client";

import { useRef, type ButtonHTMLAttributes, type ReactNode } from "react";

import { useMagneticTilt } from "@/components/marketplace/spatial/use-magnetic-tilt";
import { useCursorLightFieldRef } from "@/components/marketplace/spatial/use-cursor-light-field";
import { cn } from "@/lib/utils";

export function MagneticButton({
  children,
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode }) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const magnetic = useMagneticTilt(buttonRef, 0.85);
  useCursorLightFieldRef(buttonRef);

  const style = magnetic.style;

  return (
    <button
      type={type}
      ref={buttonRef}
      style={style}
      className={cn(
        "magnetic-control brand-glow-button liquid-glass-depth-5 cursor-light-field--no-scale",
        className,
      )}
      onMouseMove={magnetic.onMouseMove}
      onMouseLeave={magnetic.onMouseLeave}
      {...props}
    >
      <span className="magnetic-control__shine" aria-hidden />
      <span className="magnetic-control__field" aria-hidden />
      {children}
    </button>
  );
}
