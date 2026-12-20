"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const STORAGE_KEY = "shtepit-compare-ids";
const MAX = 4;

export function useCompareListings() {
  const [ids, setIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setIds(JSON.parse(raw) as string[]);
    } catch {
      setIds([]);
    }
  }, []);

  const persist = (next: string[]) => {
    setIds(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  return {
    ids,
    add: (id: string) => {
      if (ids.includes(id)) return;
      persist([...ids, id].slice(-MAX));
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