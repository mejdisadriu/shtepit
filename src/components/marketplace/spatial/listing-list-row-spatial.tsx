"use client";

import { useCallback, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";

import { useReducedMotion } from "@/components/marketplace/spatial/use-reduced-motion";
import { useCursorLightFieldRef } from "@/components/marketplace/spatial/use-cursor-light-field";

const PROX_PAD = 48;

function proximityStrength(node: HTMLElement, clientX: number, clientY: number, pad: number) {
  const rect = node.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const dx = Math.max(Math.abs(clientX - cx) - rect.width / 2, 0);
  const dy = Math.max(Math.abs(clientY - cy) - rect.height / 2, 0);
  const t = 1 - Math.min(Math.hypot(dx, dy) / pad, 1);
  return t * t;
}

export function ListingListRowSpatialShell({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  const rowRef = useRef<HTMLElement>(null);
  useCursorLightFieldRef(rowRef);
  const [motion, setMotion] = useState({ lift: 0, rx: 0, ry: 0, prox: 0, lightX: 50, lightY: 50 });

  const onPointerMove = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      if (reduced) return;
      const node = rowRef.current;
      if (!node) return;
      const prox = proximityStrength(node, event.clientX, event.clientY, PROX_PAD);
      const rect = node.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width - 0.5;
      const py = (event.clientY - rect.top) / rect.height - 0.5;
      const inside =
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom;
      const strength = inside ? 1 : prox * 0.75;
      setMotion({
        lift: strength,
        rx: -py * 2.5 * strength,
        ry: px * 2.5 * strength,
        prox,
        lightX: 50 + px * 18,
        lightY: 50 + py * 14,
      });
    },
    [reduced],
  );

  const onPointerLeave = useCallback(() => {
    setMotion({ lift: 0, rx: 0, ry: 0, prox: 0, lightX: 50, lightY: 50 });
  }, []);

  const style = {
    transform: reduced
      ? undefined
      : `perspective(900px) rotateX(${motion.rx}deg) rotateY(${motion.ry}deg) translate3d(0, ${-motion.lift * 4 - motion.prox * 2}px, ${motion.lift * 8}px)`,
    ["--row-glow-x" as string]: `${motion.lightX}%`,
    ["--row-glow-y" as string]: `${motion.lightY}%`,
    ["--row-light" as string]: motion.lift + motion.prox * 0.3,
  } as CSSProperties;

  return (
    <article
      ref={rowRef}
      className="listing-list-row-spatial cursor-light-field--no-scale"
      style={style}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      {children}
    </article>
  );
}
