type CursorLightEntry = {
  el: HTMLElement;
  padOuter: number;
  smoothX: number;
  smoothY: number;
  targetX: number;
  targetY: number;
  proximity: number;
  hover: number;
};

const entries = new Set<CursorLightEntry>();
let pointerX = -9999;
let pointerY = -9999;
let listening = false;
let rafId = 0;
let reducedMotion = false;
let coarsePointer = false;

function readMedia() {
  if (typeof window === "undefined") return;
  reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  coarsePointer = window.matchMedia("(hover: none)").matches;
}

function proximityForRect(rect: DOMRect, x: number, y: number, padOuter: number) {
  const dx = Math.max(rect.left - x, 0, x - rect.right);
  const dy = Math.max(rect.top - y, 0, y - rect.bottom);
  const edge = Math.hypot(dx, dy);
  if (edge >= padOuter) return { proximity: 0, hover: 0, localX: 50, localY: 50 };

  const inside =
    x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;

  if (inside) {
    return {
      proximity: 1,
      hover: 1,
      localX: ((x - rect.left) / rect.width) * 100,
      localY: ((y - rect.top) / rect.height) * 100,
    };
  }

  const t = 1 - edge / padOuter;
  const eased = t * t;
  const near = edge < padOuter * 0.5 ? eased * (0.55 + 0.45 * (1 - edge / (padOuter * 0.5))) : eased * 0.55;
  return { proximity: near, hover: 0, localX: 50, localY: 50 };
}

function applyEntry(entry: CursorLightEntry) {
  const rect = entry.el.getBoundingClientRect();
  const sample = proximityForRect(rect, pointerX, pointerY, entry.padOuter);

  entry.targetX = sample.localX;
  entry.targetY = sample.localY;
  entry.hover = sample.hover;

  const ease = reducedMotion ? 1 : 0.16;
  entry.smoothX += (entry.targetX - entry.smoothX) * ease;
  entry.smoothY += (entry.targetY - entry.smoothY) * ease;
  entry.proximity += (sample.proximity - entry.proximity) * ease;

  entry.el.style.setProperty("--cl-x", `${entry.smoothX}%`);
  entry.el.style.setProperty("--cl-y", `${entry.smoothY}%`);
  entry.el.style.setProperty("--cl-proximity", entry.proximity.toFixed(3));
  entry.el.style.setProperty("--cl-hover", entry.hover.toFixed(3));
}

function tick() {
  rafId = 0;
  let settling = false;

  for (const entry of entries) {
    applyEntry(entry);
    if (
      !reducedMotion &&
      (entry.proximity > 0.02 ||
        entry.hover > 0.02 ||
        Math.abs(entry.smoothX - entry.targetX) > 0.4 ||
        Math.abs(entry.smoothY - entry.targetY) > 0.4)
    ) {
      settling = true;
    }
  }

  if (settling && entries.size > 0) {
    scheduleFrame();
  }
}

function scheduleFrame() {
  if (rafId) return;
  rafId = window.requestAnimationFrame(tick);
}

function onPointerMove(event: PointerEvent) {
  pointerX = event.clientX;
  pointerY = event.clientY;
  scheduleFrame();
}

function ensureListener() {
  if (listening || coarsePointer || reducedMotion) return;
  listening = true;
  window.addEventListener("pointermove", onPointerMove, { passive: true });
}

export function registerCursorLightField(
  el: HTMLElement | null,
  options?: { padOuter?: number },
): () => void {
  readMedia();
  if (!el || coarsePointer) return () => {};

  el.classList.add("cursor-light-field");
  if (reducedMotion) {
    el.classList.add("cursor-light-field--reduced");
    return () => {
      el.classList.remove("cursor-light-field", "cursor-light-field--reduced");
    };
  }

  const entry: CursorLightEntry = {
    el,
    padOuter: options?.padOuter ?? 120,
    smoothX: 50,
    smoothY: 50,
    targetX: 50,
    targetY: 50,
    proximity: 0,
    hover: 0,
  };

  entries.add(entry);
  ensureListener();
  scheduleFrame();

  return () => {
    entries.delete(entry);
    el.style.removeProperty("--cl-x");
    el.style.removeProperty("--cl-y");
    el.style.removeProperty("--cl-proximity");
    el.style.removeProperty("--cl-hover");
    el.classList.remove("cursor-light-field", "cursor-light-field--reduced");
    if (entries.size === 0) {
      window.removeEventListener("pointermove", onPointerMove);
      listening = false;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }
  };
}
