"use client";

import Link from "next/link";
import { useTransition } from "react";

import { changeStageAction } from "@/app/(app)/[orgSlug]/crm/actions";
import { StageBadge } from "@/components/crm/stage-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  LEAD_STAGES,
  STAGE_DESCRIPTIONS,
  type Stage,
} from "@/lib/crm/domain";
import type { ClientSummary } from "@/lib/crm/queries/clients";
import { cn, formatDateTime } from "@/lib/utils";
import { toast } from "sonner";

type PipelineBoardProps = {
  orgSlug: string;
  items: ClientSummary[];
  counts: Record<Stage, number>;
  canEdit: boolean;
};

export function PipelineBoard({ orgSlug, items, counts, canEdit }: PipelineBoardProps) {
  const [pending, startTransition] = useTransition();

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

  return (
    <div className="grid gap-3 lg:grid-cols-3">
      {LEAD_STAGES.map((stage) => (
        <Card key={stage} className="flex flex-col border-border/80 bg-card/80">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-sm font-semibold">
                <StageBadge stage={stage} />
              </CardTitle>
              <span className="text-[12px] tabular-nums text-muted-foreground">
                {counts[stage] ?? clientsInStage(stage).length}
              </span>
            </div>
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              {STAGE_DESCRIPTIONS[stage]}
            </p>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col gap-2 pt-0">
            {clientsInStage(stage).map((client) => (
              <div
                key={client.id}
                className={cn(
                  "rounded-[var(--radius-md)] border border-border bg-background p-3 shadow-sm transition-shadow hover:shadow-md",
                  pending && "opacity-80",
                )}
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
              <p className="py-6 text-center text-[12px] text-muted-foreground">Empty</p>
            ) : null}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
