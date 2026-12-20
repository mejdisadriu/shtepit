"use client";

import { useEffect } from "react";

import { recordRecentlyViewed } from "@/lib/marketplace/recently-viewed";

export function ListingRecentlyViewedTracker({ propertyId }: { propertyId: string }) {
  useEffect(() => {
    recordRecentlyViewed(propertyId);
  }, [propertyId]);
  return null;
}