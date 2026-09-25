"use client";

import { useRef, type ReactNode } from "react";

import { usePointerGlow } from "@/components/marketplace/spatial/use-pointer-glow";
import { useProximityStrength } from "@/components/marketplace/spatial/use-proximity-strength";
import { useSearchControlMachineOptional } from "@/components/marketplace/spatial/search-control-machine";
import { useSpatialAccentField } from "@/components/marketplace/spatial/spatial-light-context";
import type { SpatialFieldAccent } from "@/lib/marketplace/spatial/accents";
import { cn } from "@/lib/utils";

export function ReactiveField({
  accent,
  children,
  className = "",
  dimmed = false,
  variant = "default",
  controlId,
}: {
  accent: SpatialFieldAccent;
  children: ReactNode;
  className?: string;
  dimmed?: boolean;
  variant?: "default" | "machine";
  controlId?: string;
}) {
  const fieldRef = useRef<HTMLDivElement>(null);
  const glow = usePointerGlow(fieldRef, accent);
  const proximity = useProximityStrength(fieldRef, variant === "machine" ? 40 : 52);
  const machine = useSearchControlMachineOptional();
  const inMachine = variant === "machine" && Boolean(machine) && Boolean(controlId);
  const { activate, release } = useSpatialAccentField(accent);

  const glowStrength = inMachine
    ? machine?.activeControl === controlId
      ? 1
      : Math.max(proximity.strength * 0.35, glow.strength * 0.5)
    : Math.max(glow.strength, proximity.strength * 0.45);

  const style = {
    ...glow.style,
    ["--glow-strength" as string]: glowStrength,
    ["--field-proximity" as string]: proximity.strength,
  };

  const register = (node: HTMLElement | null, active: boolean) => {
    if (!inMachine || !controlId || !machine) return;
    machine.setControl(active ? controlId : null, active ? node : null, active ? accent : null);
  };

  return (
    <div
      ref={fieldRef}
      style={style}
      data-control-id={controlId}
      className={cn(
        "reactive-field",
        variant === "machine" && "reactive-field--machine",
        dimmed && "reactive-field--dimmed",
        glowStrength > 0.12 && "reactive-field--active",
        proximity.strength > 0 && glow.strength < 0.2 && "reactive-field--approach",
        className,
      )}
      onPointerMove={(event) => {
        glow.onMouseMove(event);
        proximity.onPointerMove(event);
        if (inMachine) register(fieldRef.current, true);
        else activate();
      }}
      onPointerLeave={() => {
        glow.onMouseLeave();
        proximity.onPointerLeave();
        if (inMachine) register(null, false);
        else release();
      }}
      onFocusCapture={() => {
        glow.onFocusCapture();
        if (inMachine) register(fieldRef.current, true);
        else activate();
      }}
      onBlurCapture={() => {
        glow.onBlurCapture();
        if (inMachine) register(null, false);
        else release();
      }}
    >
      {variant === "default" ? <div className="liquid-glass__reflection" aria-hidden /> : null}
      <div className="reactive-field__glow" aria-hidden />
      <div className="reactive-field__content">{children}</div>
    </div>
  );
}
