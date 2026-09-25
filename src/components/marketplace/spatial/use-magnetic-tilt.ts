"use client";

import {
  useCallback,
  useState,
  type CSSProperties,
  type MouseEvent,
  type RefObject,
} from "react";

import { useReducedMotion } from "@/components/marketplace/spatial/use-reduced-motion";

const MAX_TILT = 5;
const MAX_SHIFT = 5;

export function useMagneticTilt<T extends HTMLElement>(
  ref: RefObject<T | null>,
  strength = 1,
) {
  const reduced = useReducedMotion();
  const [transform, setTransform] = useState({
    rx: 0,
    ry: 0,
    tx: 0,
    ty: 0,
    lift: 0,
    shineX: 50,
    shineY: 50,
    shadowX: 0,
    shadowY: 8,
  });

  const onMouseMove = useCallback(
    (event: MouseEvent<T>) => {
      if (reduced) return;
      const node = ref.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width - 0.5;
      const py = (event.clientY - rect.top) / rect.height - 0.5;
      const centerPull = 1 - Math.min(Math.hypot(px, py) / 0.72, 1);
      const field = centerPull * centerPull * strength;
      setTransform({
        rx: -py * MAX_TILT * field,
        ry: px * MAX_TILT * field,
        tx: px * MAX_SHIFT * field,
        ty: py * MAX_SHIFT * field,
        lift: field,
        shineX: (px + 0.5) * 100,
        shineY: (py + 0.5) * 100,
        shadowX: -px * 10 * field,
        shadowY: 8 + py * 6 * field,
      });
    },
    [reduced, ref, strength],
  );

  const onMouseLeave = useCallback(() => {
    setTransform({
      rx: 0,
      ry: 0,
      tx: 0,
      ty: 0,
      lift: 0,
      shineX: 50,
      shineY: 50,
      shadowX: 0,
      shadowY: 8,
    });
  }, []);

  const style = {
    transform: reduced
      ? undefined
      : `perspective(900px) translate3d(${transform.tx}px, ${transform.ty}px, 0) rotateX(${transform.rx}deg) rotateY(${transform.ry}deg) translateZ(${transform.lift * 10}px)`,
    ["--magnetic-shine-x" as string]: `${transform.shineX}%`,
    ["--magnetic-shine-y" as string]: `${transform.shineY}%`,
    ["--magnetic-shadow-x" as string]: `${transform.shadowX}px`,
    ["--magnetic-shadow-y" as string]: `${transform.shadowY}px`,
    ["--magnetic-strength" as string]: transform.lift,
    boxShadow: reduced
      ? undefined
      : `var(--magnetic-shadow-x, 0) var(--magnetic-shadow-y, 8px) 28px -14px rgb(0 0 0 / calc(0.22 + var(--magnetic-strength, 0) * 0.12))`,
  } as CSSProperties;

  return { style, onMouseMove, onMouseLeave, lift: transform.lift };
}
