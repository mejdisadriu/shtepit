"use client";

import { useCallback, useState, type PointerEvent as ReactPointerEvent, type RefObject } from "react";

import { useReducedMotion } from "@/components/marketplace/spatial/use-reduced-motion";

const DEFAULT_PAD = 44;

/** 0–1 strength from pointer distance to element (includes padded pre-hover zone). */
export function useProximityStrength<T extends HTMLElement>(
  ref: RefObject<T | null>,
  pad = DEFAULT_PAD,
) {
  const reduced = useReducedMotion();
  const [strength, setStrength] = useState(0);

  const onPointerMove = useCallback(
    (event: ReactPointerEvent<T>) => {
      if (reduced) return;
      const node = ref.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = Math.max(Math.abs(event.clientX - cx) - rect.width / 2, 0);
      const dy = Math.max(Math.abs(event.clientY - cy) - rect.height / 2, 0);
      const edgeDist = Math.hypot(dx, dy);
      const t = 1 - Math.min(edgeDist / pad, 1);
      setStrength(t * t);
    },
    [pad, reduced, ref],
  );

  const onPointerLeave = useCallback(() => setStrength(0), []);

  return { strength: reduced ? 0 : strength, onPointerMove, onPointerLeave };
}
