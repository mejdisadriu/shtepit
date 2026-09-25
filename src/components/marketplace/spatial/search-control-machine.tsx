"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { useSpatialAccentControl } from "@/components/marketplace/spatial/spatial-light-context";
import type { SpatialFieldAccent } from "@/lib/marketplace/spatial/accents";
import { cn } from "@/lib/utils";

type SearchMachineContextValue = {
  activeControl: string | null;
  setControl: (id: string | null, node: HTMLElement | null, accent: SpatialFieldAccent | null) => void;
  isDimmed: (id: string) => boolean;
};

const SearchMachineContext = createContext<SearchMachineContextValue | null>(null);

function updateBeam(root: HTMLElement, node: HTMLElement) {
  const rootRect = root.getBoundingClientRect();
  const nodeRect = node.getBoundingClientRect();
  const x = ((nodeRect.left + nodeRect.width / 2 - rootRect.left) / rootRect.width) * 100;
  const y = ((nodeRect.top + nodeRect.height / 2 - rootRect.top) / rootRect.height) * 100;
  root.style.setProperty("--machine-beam-x", `${Math.min(100, Math.max(0, x))}%`);
  root.style.setProperty("--machine-beam-y", `${Math.min(100, Math.max(0, y))}%`);
}

export function SearchControlMachine({
  children,
  className = "",
  label = "Search controls",
}: {
  children: ReactNode;
  className?: string;
  label?: string;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const setSpatialAccent = useSpatialAccentControl();
  const [activeControl, setActiveControl] = useState<string | null>(null);

  const setControl = useCallback(
    (id: string | null, node: HTMLElement | null, accent: SpatialFieldAccent | null) => {
      setActiveControl(id);
      const root = rootRef.current;
      if (!root) return;
      if (id && node && accent) {
        updateBeam(root, node);
        root.dataset.activeControl = id;
        setSpatialAccent(accent);
      } else {
        root.dataset.activeControl = "";
        setSpatialAccent(null);
      }
    },
    [setSpatialAccent],
  );

  const isDimmed = useCallback(
    (id: string) => activeControl !== null && activeControl !== id,
    [activeControl],
  );

  const value = useMemo(
    () => ({ activeControl, setControl, isDimmed }),
    [activeControl, setControl, isDimmed],
  );

  return (
    <SearchMachineContext.Provider value={value}>
      <div
        ref={rootRef}
        className={cn("search-control-machine", className)}
        data-active-control={activeControl ?? ""}
        aria-label={label}
      >
        <div className="search-control-machine__beam" aria-hidden />
        {children}
      </div>
    </SearchMachineContext.Provider>
  );
}

export function useSearchControlMachine() {
  const ctx = useContext(SearchMachineContext);
  if (!ctx) {
    throw new Error("useSearchControlMachine must be used within SearchControlMachine");
  }
  return ctx;
}

export function useSearchControlMachineOptional() {
  return useContext(SearchMachineContext);
}
