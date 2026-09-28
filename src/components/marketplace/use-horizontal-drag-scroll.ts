"use client";

import { useEffect, useRef, type RefObject } from "react";

/** Mouse drag-to-scroll for horizontal rails (touch uses native overflow scroll). */
export function useHorizontalDragScroll(
  ref: RefObject<HTMLElement | null>,
  enabled = true,
): void {
  const state = useRef({
    active: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });

  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      const target = event.target as HTMLElement;
      if (target.closest("[data-photo-carousel]")) return;

      state.current = {
        active: true,
        startX: event.clientX,
        scrollLeft: el.scrollLeft,
        moved: false,
      };
      el.setPointerCapture(event.pointerId);
      el.classList.add("is-dragging");
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!state.current.active) return;
      const dx = event.clientX - state.current.startX;
      if (Math.abs(dx) > 4) state.current.moved = true;
      el.scrollLeft = state.current.scrollLeft - dx;
    };

    const endDrag = (event: PointerEvent) => {
      if (!state.current.active) return;
      state.current.active = false;
      el.classList.remove("is-dragging");
      try {
        el.releasePointerCapture(event.pointerId);
      } catch {
        /* ignore */
      }
    };

    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointermove", onPointerMove);
    el.addEventListener("pointerup", endDrag);
    el.addEventListener("pointercancel", endDrag);

    return () => {
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerup", endDrag);
      el.removeEventListener("pointercancel", endDrag);
    };
  }, [ref, enabled]);
}
