"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

import {
  MARKETPLACE_RESULTS_VIEW_STORAGE_KEY,
  marketplaceQueryString,
  type MarketplaceListQuery,
} from "@/lib/validation/marketplace";

export function MarketplaceResultsViewSessionSync({ query }: { query: MarketplaceListQuery }) {
  const router = useRouter();
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;

    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.has("view")) return;

    const saved = sessionStorage.getItem(MARKETPLACE_RESULTS_VIEW_STORAGE_KEY);
    if (saved !== "list" && saved !== "map") return;

    router.replace(
      `/marketplace${marketplaceQueryString({ ...query, view: saved as "list" | "map" })}`,
      {
      scroll: false,
    });
  }, [query, router]);

  return null;
}
