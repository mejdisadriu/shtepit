"use client";

import { useRouter } from "next/navigation";
import type { MouseEvent, ReactNode } from "react";

import { shouldIgnoreListingSurfaceClick } from "@/components/marketplace/listing-click-navigate";

export function ListingListRowClickSurface({
  propertyId,
  className,
  children,
}: {
  propertyId: string;
  className?: string;
  children: ReactNode;
}) {
  const router = useRouter();

  const onClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.defaultPrevented) return;
    if (shouldIgnoreListingSurfaceClick(event.target)) return;
    router.push(`/marketplace/${propertyId}`);
  };

  return (
    <div className={className} onClick={onClick}>
      {children}
    </div>
  );
}
