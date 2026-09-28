"use client";

import { ExternalLink } from "lucide-react";
import Link from "next/link";

import { useAppLocale } from "@/components/marketplace/marketplace-locale-provider";

const PUBLIC_SITE = "https://shtepit.com";

export function AgencyVisitPublicButton({ className }: { className?: string }) {
  const { app: t } = useAppLocale();

  return (
    <Link
      href={PUBLIC_SITE}
      target="_blank"
      rel="noopener noreferrer"
      className={className ?? "agency-visit-public"}
    >
      <ExternalLink className="size-4 shrink-0" aria-hidden />
      <span className="min-w-0 flex-1 text-left">
        <span className="block truncate">{t.shell.visitPublic}</span>
        <span className="block truncate text-[11px] font-medium text-muted-foreground">
          {t.shell.visitPublicHint}
        </span>
      </span>
    </Link>
  );
}
