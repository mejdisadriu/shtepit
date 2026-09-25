"use client";

import {
  useCallback,
  useState,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";

import { useReducedMotion } from "@/components/marketplace/spatial/use-reduced-motion";
import type { SpatialFieldAccent } from "@/lib/marketplace/spatial/accents";
import { SPATIAL_ACCENT_VAR } from "@/lib/marketplace/spatial/accents";

export function usePointerGlow<T extends HTMLElement>(
  ref: RefObject<T | null>,
  accent: SpatialFieldAccent,
) {
  const reduced = useReducedMotion();
  const [strength, setStrength] = useState(0);
  const [coords, setCoords] = useState({ x: 50, y: 50 });

  const updateFromEvent = useCallback(
    (clientX: number, clientY: number, active: number) => {
      const node = ref.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const x = ((clientX - rect.left) / rect.width) * 100;
      const y = ((clientY - rect.top) / rect.height) * 100;
      setCoords({ x: Math.min(100, Math.max(0, x)), y: Math.min(100, Math.max(0, y)) });
      setStrength(active);
    },
    [ref],
  );

  const onMouseMove = useCallback(
    (event: MouseEvent<T> | ReactPointerEvent<T>) => {
      if (reduced) return;
      updateFromEvent(event.clientX, event.clientY, 1);
    },
    [reduced, updateFromEvent],
  );

  const onMouseLeave = useCallback(() => setStrength(0), []);

  const onFocusCapture = useCallback(() => setStrength(1), []);
  const onBlurCapture = useCallback(() => setStrength(0), []);

  const style = {
    ["--pointer-x" as string]: `${coords.x}%`,
    ["--pointer-y" as string]: `${coords.y}%`,
    ["--field-accent" as string]: SPATIAL_ACCENT_VAR[accent],
    ["--glow-strength" as string]: reduced ? 0 : strength,
  } as CSSProperties;

  return { style, onMouseMove, onMouseLeave, onFocusCapture, onBlurCapture, strength };
}
