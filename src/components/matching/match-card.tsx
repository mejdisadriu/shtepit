import Link from "next/link";

import { StageBadge } from "@/components/crm/stage-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PROPERTY_STATUS_LABELS } from "@/lib/properties/domain";
import type { MatchListItem } from "@/lib/matching/match-list-item";
import type { Stage } from "@/lib/crm/domain";
import { formatBudget } from "@/lib/crm/domain";
import { cn } from "@/lib/utils";

export function MatchScoreBadge({ score, className }: { score: number; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex min-w-[3rem] justify-center rounded-full px-2 py-0.5 text-[12px] font-semibold tabular-nums",
        score >= 80
          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
          : score >= 50
            ? "bg-amber-500/15 text-amber-800 dark:text-amber-300"
            : "bg-muted text-muted-foreground",
        className,
      )}
    >
      {score}%
    </span>
  );
}

export function MatchExplanationPanel({
  explanation,
  compact,
}: {
  explanation: MatchListItem["explanation"];
  compact?: boolean;
}) {
  return (
    <div className={cn("space-y-3 text-[12px]", compact && "space-y-2")}>
      {explanation.strengths.length > 0 ? (
        <div>
          <p className="font-semibold text-foreground">Strengths</p>
          <ul className="mt-1 list-inside list-disc text-muted-foreground">
            {explanation.strengths.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {explanation.mismatches.length > 0 ? (
        <div>
          <p className="font-semibold text-foreground">Potential mismatch</p>
          <ul className="mt-1 list-inside list-disc text-amber-800 dark:text-amber-300">
            {explanation.mismatches.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {!compact && explanation.unknowns.length > 0 ? (
        <div>
          <p className="font-semibold text-muted-foreground">Unknown</p>
          <ul className="mt-1 list-inside list-disc text-muted-foreground">
            {explanation.unknowns.slice(0, 4).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {explanation.semantic.status === "not_configured" ? (
        <p className="text-[11px] text-muted-foreground">{explanation.semantic.note}</p>
      ) : null}
    </div>
  );
}

export function MatchCard({
  orgSlug,
  item,
  focus,
}: {
  orgSlug: string;
  item: MatchListItem;
  focus?: "client" | "property" | "both";
}) {
  const showClient = focus !== "client";
  const showProperty = focus !== "property";

  return (
    <Card className="border-border/80">
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-2">
        <div className="min-w-0 space-y-1">
          {showProperty ? (
            <CardTitle className="text-base font-semibold leading-snug">
              <Link
                href={`/${orgSlug}/properties/${item.property.id}`}
                className="hover:text-brand"
              >
                {item.property.title}
              </Link>
            </CardTitle>
          ) : null}
          {showClient ? (
            <p className="text-[13px] text-muted-foreground">
              <Link
                href={`/${orgSlug}/clients/${item.client.id}`}
                className="font-medium text-foreground hover:text-brand"
              >
                {item.client.name}
              </Link>
              <StageBadge stage={item.client.stage as Stage} className="ml-2 align-middle" />
            </p>
          ) : null}
          {showProperty ? (
            <p className="text-[11px] text-muted-foreground">
              {PROPERTY_STATUS_LABELS[item.property.status as keyof typeof PROPERTY_STATUS_LABELS] ??
                item.property.status}
              {item.property.city ? ` · ${item.property.city}` : ""}
              {item.property.price
                ? ` · ${formatBudget(item.property.price, item.property.price, item.property.currency)}`
                : ""}
            </p>
          ) : null}
        </div>
        <MatchScoreBadge score={item.score} />
      </CardHeader>
      <CardContent>
        <MatchExplanationPanel explanation={item.explanation} compact />
      </CardContent>
    </Card>
  );
}

export function MatchList({
  orgSlug,
  items,
  focus,
  emptyTitle = "No matches yet",
  emptyDescription = "Matches appear when client requirements align with listings.",
}: {
  orgSlug: string;
  items: MatchListItem[];
  focus?: "client" | "property" | "both";
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  if (items.length === 0) {
    return (
      <p className="text-[13px] text-muted-foreground">
        {emptyTitle}. {emptyDescription}
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.id}>
          <MatchCard orgSlug={orgSlug} item={item} focus={focus} />
        </li>
      ))}
    </ul>
  );
}
