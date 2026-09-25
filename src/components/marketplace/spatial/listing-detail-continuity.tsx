"use client";

import { useEffect, useState, type ReactNode } from "react";

import {
  clearListingMorph,
  readListingMorph,
  type ListingMorphPayload,
} from "@/lib/marketplace/spatial/listing-morph";

export function ListingDetailContinuity({
  listingId,
  children,
}: {
  listingId: string;
  children: ReactNode;
}) {
  const [morph, setMorph] = useState<ListingMorphPayload | null>(() => readListingMorph(listingId));

  useEffect(() => {
    if (!morph) return;
    const timer = window.setTimeout(() => {
      setMorph(null);
      clearListingMorph();
    }, 700);
    return () => window.clearTimeout(timer);
  }, [morph]);

  return (
    <>
      {morph ? (
        <div className="listing-morph-bridge" aria-hidden>
          <div className="listing-morph-bridge__plane">
            {morph.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={morph.imageUrl} alt="" className="listing-morph-bridge__image" />
            ) : null}
            <div className="listing-morph-bridge__meta">
              <p className="spatial-type-price text-brand">{morph.price}</p>
              <p className="spatial-type-location text-muted-foreground">{morph.location}</p>
            </div>
          </div>
        </div>
      ) : null}
      {children}
    </>
  );
}
