"use client";

import { CheckCircle2, Circle } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  evaluatePublishReadiness,
  type PublishReadinessInput,
} from "@/lib/agency/publish-readiness";

export function PublishReadinessPanel(props: PublishReadinessInput) {
  const { ready, score, items } = evaluatePublishReadiness(props);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center justify-between text-[15px]">
          <span>Publish readiness</span>
          <span
            className={
              ready
                ? "text-[13px] font-medium text-emerald-600"
                : "text-[13px] font-medium text-amber-600"
            }
          >
            {score}% · {ready ? "Ready" : "Incomplete"}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-2">
          {items.map((item) => (
            <li key={item.key} className="flex gap-2 text-[13px]">
              {item.ok ? (
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden />
              ) : (
                <Circle className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
              )}
              <div>
                <p className={item.ok ? "text-foreground" : "text-foreground"}>{item.label}</p>
                {!item.ok && item.hint ? (
                  <p className="text-[12px] text-muted-foreground">{item.hint}</p>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
