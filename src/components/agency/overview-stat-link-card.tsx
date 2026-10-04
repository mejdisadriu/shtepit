"use client";

import Link from "next/link";
import { useState } from "react";

import { useAppLocale } from "@/components/marketplace/marketplace-locale-provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

export function OverviewStatLinkCard({
  href,
  label,
  value,
  valueLabel,
  detail,
}: {
  href?: string;
  label: string;
  value: number | string;
  valueLabel?: string;
  detail: string;
}) {
  const [open, setOpen] = useState(false);
  const { app: t } = useAppLocale();

  return (
    <>
      <button type="button" className="overview-stat-btn" onClick={() => setOpen(true)}>
        <span className="overview-stat-btn__label">{label}</span>
        <span className="overview-stat-btn__value">{valueLabel ?? value}</span>
        <span className="overview-stat-btn__hint">{t.overview.clickForDetails}</span>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="overview-stat-modal max-w-md rounded-[22px] border border-border/60 bg-surface/95 p-0 shadow-2xl backdrop-blur-xl">
          <div className="overview-stat-modal__head border-b border-border/50 px-5 py-4">
            <DialogTitle className="text-lg font-bold tracking-tight text-foreground">
              {label}
            </DialogTitle>
            <p className="overview-stat-modal__value mt-1 tabular-nums">{valueLabel ?? value}</p>
          </div>
          <div className="px-5 py-4">
            <DialogDescription asChild>
              <p className="text-[14px] leading-relaxed text-muted-foreground">{detail}</p>
            </DialogDescription>
          </div>
          <div className="flex flex-wrap gap-2 border-t border-border/50 px-5 py-4">
            {href ? (
              <Button asChild variant="primary" size="sm">
                <Link href={href} onClick={() => setOpen(false)}>
                  {href.includes("members")
                    ? t.overview.viewMembers
                    : href.includes("deals")
                      ? t.overview.viewDeals
                      : t.overview.openFullPage}
                </Link>
              </Button>
            ) : null}
            <Button type="button" variant="secondary" size="sm" onClick={() => setOpen(false)}>
              {t.overview.close}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
