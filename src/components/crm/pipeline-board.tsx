"use client";

import Link from "next/link";
import { useState, useTransition, type KeyboardEvent, type MouseEvent } from "react";

import { changeStageAction } from "@/app/(app)/[orgSlug]/crm/actions";
import { PipelineStageDialog } from "@/components/crm/pipeline-stage-dialog";
import {
  LEAD_STAGES,
  STAGE_DESCRIPTIONS,
  STAGE_LABELS,
  type Stage,
} from "@/lib/crm/domain";
import type { ClientSummary } from "@/lib/crm/queries/clients";
import type { LeadStageActivitiesMap } from "@/lib/crm/queries/timeline";
import { cn, formatDateTime } from "@/lib/utils";
import { toast } from "sonner";

type PipelineBoardProps = {
  orgSlug: string;
  items: ClientSummary[];
  counts: Record<Stage, number>;
  activitiesByStage: LeadStageActivitiesMap;
  canEdit: boolean;
};

export function PipelineBoard({
  orgSlug,
  items,
  counts,
  activitiesByStage,
  canEdit,
}: PipelineBoardProps) {
  const [pending, startTransition] = useTransition();
  type LeadStage = (typeof LEAD_STAGES)[number];
  const [detailStage, setDetailStage] = useState<LeadStage | null>(null);

  function clientsInStage(stage: Stage) {
    return items.filter((c) => c.stage === stage);
  }

  function advance(clientId: string, stage: Stage) {
    if (!canEdit) return;
    const formData = new FormData();
    formData.set("orgSlug", orgSlug);
    formData.set("clientId", clientId);
    formData.set("stage", stage);
    startTransition(async () => {
      const result = await changeStageAction(formData);
      if (result.status === "success") toast.success(result.message);
      else toast.error(result.message);
    });
  }

  function openStageDetail(stage: LeadStage) {
    setDetailStage(stage);
  }

  function onColumnClick(stage: LeadStage, event: MouseEvent) {
    if ((event.target as HTMLElement).closest("a, button")) return;
    openStageDetail(stage);
  }

  function onColumnKeyDown(stage: LeadStage, event: KeyboardEvent) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openStageDetail(stage);
    }
  }

  return (
    <>
    <div className="crm-pipeline-board">
      {LEAD_STAGES.map((stage) => (
        <article
          key={stage}
          role="button"
          tabIndex={0}
          className={cn("crm-pipeline-column", `crm-pipeline-column--${stage}`)}
          onClick={(e) => onColumnClick(stage, e)}
          onKeyDown={(e) => onColumnKeyDown(stage, e)}
          aria-label={`${STAGE_LABELS[stage]} — shiko aktivitetin`}
        >
          <header className="crm-pipeline-column__head">
            <div className="crm-pipeline-column__head-row">
              <span className="crm-pipeline-column__badge">{STAGE_LABELS[stage]}</span>
              <span className="crm-pipeline-column__count">
                {counts[stage] ?? clientsInStage(stage).length}
              </span>
            </div>
            <p className="crm-pipeline-column__desc">{STAGE_DESCRIPTIONS[stage]}</p>
          </header>
          <div className="crm-pipeline-column__body">
            {clientsInStage(stage).map((client) => (
              <div
                key={client.id}
                className={cn("crm-pipeline-column__card", pending && "opacity-80")}
              >
                <Link
                  href={`/${orgSlug}/clients/${client.id}`}
                  className="block font-medium text-foreground hover:text-brand"
                >
                  {client.name}
                </Link>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {client.assignedAgentName ?? "Unassigned"} ·{" "}
                  {formatDateTime(client.lastActivityAt)}
                </p>
                {canEdit ? (
                  <button
                    type="button"
                    className="mt-2 text-[11px] font-medium text-brand hover:underline"
                    onClick={() => {
                      const next =
                        stage === "new"
                          ? "contacted"
                          : stage === "contacted"
                            ? "qualified"
                            : "active";
                      advance(client.id, next);
                    }}
                  >
                    Advance →
                  </button>
                ) : null}
              </div>
            ))}
            {clientsInStage(stage).length === 0 ? (
              <p className="crm-pipeline-column__empty">Empty</p>
            ) : null}
          </div>
        </article>
      ))}
    </div>

    <PipelineStageDialog
      orgSlug={orgSlug}
      stage={detailStage}
      open={detailStage !== null}
      onOpenChange={(open) => {
        if (!open) setDetailStage(null);
      }}
      count={detailStage ? (counts[detailStage] ?? 0) : 0}
      activities={detailStage ? (activitiesByStage[detailStage] ?? []) : []}
    />
    </>
  );
}
