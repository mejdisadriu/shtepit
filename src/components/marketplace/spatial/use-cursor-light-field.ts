"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";

import { registerCursorLightField } from "@/lib/marketplace/spatial/cursor-light-controller";

export function useCursorLightField<T extends HTMLElement>(options?: { padOuter?: number }) {
  const cleanupRef = useRef<(() => void) | null>(null);
  const padOuter = options?.padOuter;

  useEffect(() => () => cleanupRef.current?.(), []);

  return useCallback(
    (node: T | null) => {
      cleanupRef.current?.();
      cleanupRef.current = node ? registerCursorLightField(node, { padOuter }) : null;
    },
    [padOuter],
  );
}

export function useCursorLightFieldRef<T extends HTMLElement>(
  ref: RefObject<T | null>,
  options?: { padOuter?: number },
) {
  const attach = useCursorLightField<T>(options);

  useEffect(() => {
    attach(ref.current);
    return () => attach(null);
  }, [attach, ref]);
}
