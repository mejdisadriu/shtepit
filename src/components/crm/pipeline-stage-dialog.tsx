"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ACTIVITY_LABELS,
  STAGE_DESCRIPTIONS,
  STAGE_LABELS,
  type ActivityType,
  type Stage,
} from "@/lib/crm/domain";
import type { LeadStageActivityItem } from "@/lib/crm/queries/timeline";
import { cn, formatDateTime } from "@/lib/utils";

export function PipelineStageDialog({
  orgSlug,
  stage,
  open,
  onOpenChange,
  count,
  activities,
}: {
  orgSlug: string;
  stage: "new" | "contacted" | "qualified" | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  count: number;
  activities: LeadStageActivityItem[];
}) {
  if (!stage) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "crm-pipeline-stage-modal max-h-[85vh] max-w-lg overflow-hidden rounded-[20px] p-0",
          stage && `crm-pipeline-stage-modal--${stage}`,
        )}
      >
        <div className="crm-pipeline-stage-modal__head px-5 py-4">
          <DialogTitle className="text-lg font-extrabold tracking-tight">
            {STAGE_LABELS[stage]}
          </DialogTitle>
          <p className="mt-1 text-[13px] font-semibold text-foreground/80">
            {count} lead{count === 1 ? "" : "s"} · aktiviteti i fundit
          </p>
          <DialogDescription className="mt-2 text-[13px] leading-relaxed">
            {STAGE_DESCRIPTIONS[stage]}
          </DialogDescription>
        </div>

        <div className="max-h-[50vh] overflow-y-auto px-5 pb-4">
          {activities.length === 0 ? (
            <p className="py-8 text-center text-[13px] font-medium text-muted-foreground">
              Ende pa aktivitet. Kur ekipi ndryshon fazën ose regjistron kontakt, shfaqet këtu.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {activities.map((item) => (
                <li key={item.id} className="crm-pipeline-stage-modal__row">
                  <p className="text-[13px] font-bold leading-snug text-foreground">
                    {item.summary}
                  </p>
                  <p className="mt-1 text-[12px] font-medium text-foreground/75">
                    <Link
                      href={`/${orgSlug}/clients/${item.clientId}`}
                      className="text-brand hover:underline"
                      onClick={() => onOpenChange(false)}
                    >
                      {item.clientName}
                    </Link>
                    <span className="opacity-50"> · </span>
                    {ACTIVITY_LABELS[item.type as ActivityType] ?? item.type}
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {item.actorName ? `Nga ${item.actorName}` : "Sistem"} ·{" "}
                    {formatDateTime(item.occurredAt)}
                  </p>
                  {item.detail ? (
                    <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">
                      {item.detail}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-border/50 px-5 py-3">
          <Button type="button" variant="secondary" size="sm" onClick={() => onOpenChange(false)}>
            Mbyll
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
