"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { AgencyIosBackBar } from "@/components/shell/agency-ios-back-bar";
import { useAppLocale } from "@/components/marketplace/marketplace-locale-provider";

function normalizePath(path: string): string {
  if (path.length > 1 && path.endsWith("/")) {
    return path.slice(0, -1);
  }
  return path;
}

export function SettingsSectionLayout({
  orgSlug,
  children,
}: {
  orgSlug: string;
  children: ReactNode;
}) {
  const pathname = normalizePath(usePathname());
  const { app: t } = useAppLocale();
  const settingsRoot = `/${orgSlug}/settings`;
  const isHub = pathname === settingsRoot;
  const showBack = pathname.startsWith(`${settingsRoot}/`);

  return (
    <div>
      {showBack && !isHub ? (
        <div className="sticky top-14 z-20 -mx-4 mb-5 border-b border-border/80 bg-background/95 px-4 py-2.5 backdrop-blur-sm sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <AgencyIosBackBar href={settingsRoot} label={t.settings.title} />
        </div>
      ) : null}
      {children}
    </div>
  );
}
