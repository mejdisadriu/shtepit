import { KeyRound, Settings2 } from "lucide-react";

import { Alert } from "@/components/ui/feedback";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { IntegrationStatus } from "@/lib/config/integration-types";

/**
 * Rendered wherever a feature depends on configuration that is absent.
 *
 * It names the exact variables that are missing and how to obtain them, so
 * the reader can fix it rather than guess. This is what appears instead of a
 * control that looks like it works.
 */
export function NotConfigured({
  statuses,
  heading = "Configuration required",
  intro,
}: {
  statuses: IntegrationStatus[];
  heading?: string;
  intro?: string;
}) {
  const unconfigured = statuses.filter((status) => !status.configured);
  if (unconfigured.length === 0) return null;

  return (
    <Card className="border-warning/30 bg-warning-subtle/40">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Settings2 className="size-4 text-warning" aria-hidden />
          <CardTitle>{heading}</CardTitle>
        </div>
        {intro ? (
          <p className="text-[13px] leading-relaxed text-muted-foreground">{intro}</p>
        ) : null}
      </CardHeader>

      <CardContent className="space-y-4">
        {unconfigured.map((status) => (
          <div key={status.id} className="space-y-2">
            <p className="text-[13px] font-semibold text-foreground">{status.name}</p>
            <p className="text-[13px] leading-relaxed text-muted-foreground">
              {status.purpose}
            </p>

            <div className="flex flex-wrap items-center gap-1.5">
              <KeyRound className="size-3.5 text-muted-foreground" aria-hidden />
              {status.missing.map((variable) => (
                <code
                  key={variable}
                  className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[11px] text-foreground"
                >
                  {variable}
                </code>
              ))}
            </div>

            <p className="text-[12px] leading-relaxed text-muted-foreground">
              {status.docsHint}
            </p>
          </div>
        ))}

        <Alert tone="info">
          Set these in <code className="font-mono text-[12px]">.env.local</code>, then
          restart the development server. The file{" "}
          <code className="font-mono text-[12px]">.env.example</code> lists every
          variable the application reads.
        </Alert>
      </CardContent>
    </Card>
  );
}
