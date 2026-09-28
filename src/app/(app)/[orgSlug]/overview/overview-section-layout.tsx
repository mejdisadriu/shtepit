"use client";

import type { ReactNode } from "react";

import { AgencyIosBackBar } from "@/components/shell/agency-ios-back-bar";
import { useAppLocale } from "@/components/marketplace/marketplace-locale-provider";

export function OverviewSectionLayout({
  orgSlug,
  children,
}: {
  orgSlug: string;
  children: ReactNode;
}) {
  const { app: t } = useAppLocale();

  return (
    <div>
      <div className="mb-5">
        <AgencyIosBackBar href={`/${orgSlug}`} label={t.nav.items.overview} />
      </div>
      {children}
    </div>
  );
}
