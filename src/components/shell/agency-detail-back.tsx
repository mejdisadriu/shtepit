"use client";

import type { ReactNode } from "react";

import { AgencyIosBackBar } from "@/components/shell/agency-ios-back-bar";

/** iOS-style back row above detail pages (list → detail). */
export function AgencyDetailBack({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-6 space-y-4">
      <AgencyIosBackBar href={href} label={label} />
      {children}
    </div>
  );
}
