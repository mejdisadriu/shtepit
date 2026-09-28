"use client";

import { usePathname } from "next/navigation";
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
  const pathname = usePathname();
  const { app: t } = useAppLocale();
  const overviewRoot = `/${orgSlug}`;
  const isOverviewHub = pathname === overviewRoot;

  return (
    <div>
      {!isOverviewHub ? (
        <div className="mb-5">
          <AgencyIosBackBar href={overviewRoot} label={t.nav.items.overview} />
        </div>
      ) : null}
      {children}
    </div>
  );
}
