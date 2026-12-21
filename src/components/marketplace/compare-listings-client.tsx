"use client";

import Link from "next/link";
import { useCallback, useSyncExternalStore } from "react";

import {
  MARKETPLACE_COMPARE_CHANGED_EVENT,
  MARKETPLACE_COMPARE_MAX_ITEMS,
  MARKETPLACE_COMPARE_STORAGE_KEY,
  readCompareListingIds,
  writeCompareListingIds,
} from "@/lib/marketplace/compare";

function subscribeCompareIds(onStoreChange: () => void) {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => {
    if (event.key === MARKETPLACE_COMPARE_STORAGE_KEY) onStoreChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(MARKETPLACE_COMPARE_CHANGED_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(MARKETPLACE_COMPARE_CHANGED_EVENT, onStoreChange);
  };
}

export function useCompareListings() {
  const ids = useSyncExternalStore(subscribeCompareIds, readCompareListingIds, () => []);

  const persist = useCallback((next: string[]) => {
    writeCompareListingIds(next);
  }, []);

  return {
    ids,
    add: (id: string) => {
      if (ids.includes(id)) return;
      persist([...ids, id].slice(-MARKETPLACE_COMPARE_MAX_ITEMS));
    },
    remove: (id: string) => persist(ids.filter((x) => x !== id)),
    clear: () => persist([]),
  };
}

export function CompareNavLink() {
  const { ids } = useCompareListings();
  if (ids.length === 0) return null;
  return (
    <Link
      href={`/compare?ids=${ids.join(",")}`}
      className="text-[13px] font-semibold text-brand hover:underline"
    >
      Compare ({ids.length})
    </Link>
  );
}

export function AddToCompareButton({ propertyId }: { propertyId: string }) {
  const { ids, add, remove } = useCompareListings();
  const active = ids.includes(propertyId);
  return (
    <button
      type="button"
      className="text-[13px] font-semibold text-brand hover:underline"
      onClick={() => (active ? remove(propertyId) : add(propertyId))}
    >
      {active ? "Remove from compare" : "Add to compare"}
    </button>
  );
}