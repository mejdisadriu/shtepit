import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { PipelineFunnelMetrics } from "@/lib/agency/funnel-metrics";

export function FunnelMetricsPanel({ metrics }: { metrics: PipelineFunnelMetrics }) {
  const stages = [
    { label: "New leads", value: metrics.newLeads },
    { label: "Qualified", value: metrics.qualified },
    { label: "Viewings scheduled", value: metrics.viewingsScheduled },
    { label: "Viewings completed", value: metrics.viewingsCompleted },
    { label: "Open deals", value: metrics.dealsOpen },
    { label: "Deals closed", value: metrics.dealsClosed },
  ];

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold tracking-[-0.02em]">Pipeline funnel</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {stages.map((s) => (
          <Card key={s.label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-[13px] font-medium text-muted-foreground">
                {s.label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold tabular-nums">{s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <p className="text-[12px] text-muted-foreground">
        Lead → viewing:{" "}
        {metrics.conversionLeadToViewing != null
          ? `${metrics.conversionLeadToViewing}%`
          : "—"}{" "}
        · Viewing → closed deal:{" "}
        {metrics.conversionViewingToDeal != null ? `${metrics.conversionViewingToDeal}%` : "—"}
      </p>
    </div>
  );
}
