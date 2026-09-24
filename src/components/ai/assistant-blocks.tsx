"use client";

import Link from "next/link";

import { MatchScoreBadge } from "@/components/matching/match-card";
import { Button } from "@/components/ui/button";
import type {
  AgentUiPayload,
  ConfirmationBlock,
  PropertyMatchCard,
  UiBlock,
} from "@/lib/ai/ui-block-types";

export function AssistantUiBlocks({
  ui,
  onConfirm,
  onReject,
  confirmPending,
}: {
  ui: AgentUiPayload;
  onConfirm: (actionId: string) => void;
  onReject: (actionId: string) => void;
  confirmPending?: string | null;
}) {
  return (
    <div className="space-y-4">
      {ui.blocks.map((block, index) => (
        <AssistantUiBlock
          key={`${block.type}-${index}`}
          block={block}
          onConfirm={onConfirm}
          onReject={onReject}
          confirmPending={confirmPending}
        />
      ))}
    </div>
  );
}

function AssistantUiBlock({
  block,
  onConfirm,
  onReject,
  confirmPending,
}: {
  block: UiBlock;
  onConfirm: (actionId: string) => void;
  onReject: (actionId: string) => void;
  confirmPending?: string | null;
}) {
  if (block.type === "property_match_cards") {
    return (
      <div className="space-y-3">
        {block.clientName ? (
          <p className="text-[13px] font-medium text-foreground">
            Matches for {block.clientName}
          </p>
        ) : null}
        <div className="grid gap-3 sm:grid-cols-2">
          {block.cards.map((card) => (
            <PropertyMatchCardView key={card.propertyId} card={card} />
          ))}
        </div>
      </div>
    );
  }

  if (block.type === "confirmation") {
    return (
      <ConfirmationCardView
        block={block}
        onConfirm={onConfirm}
        onReject={onReject}
        loading={confirmPending === block.actionId}
      />
    );
  }

  if (block.type === "summary_header") {
    return (
      <div className="rounded-lg border border-border bg-background p-3">
        <p className="text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">
          {block.title}
        </p>
        <pre className="mt-2 whitespace-pre-wrap font-sans text-[13px] text-foreground">
          {block.body}
        </pre>
      </div>
    );
  }

  return null;
}

function PropertyMatchCardView({ card }: { card: PropertyMatchCard }) {
  return (
    <article className="overflow-hidden rounded-lg border border-border bg-surface">
      {card.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={card.imageUrl} alt="" className="h-32 w-full object-cover" />
      ) : (
        <div className="flex h-32 items-center justify-center bg-muted text-[12px] text-muted-foreground">
          No photo
        </div>
      )}
      <div className="space-y-2 p-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-[13px] font-semibold leading-snug">{card.title}</h3>
          <MatchScoreBadge score={card.matchScore} />
        </div>
        <p className="text-[12px] text-muted-foreground">
          {card.priceLabel} · {card.locationLabel}
        </p>
        {card.reasons.length > 0 ? (
          <ul className="list-inside list-disc text-[11px] text-muted-foreground">
            {card.reasons.slice(0, 3).map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        ) : null}
        <div className="flex flex-wrap gap-2 pt-1">
          {card.actions.map((action) => (
            <Button key={action.href} asChild variant="secondary" size="sm">
              <Link href={action.href}>{action.label}</Link>
            </Button>
          ))}
        </div>
      </div>
    </article>
  );
}

function ConfirmationCardView({
  block,
  onConfirm,
  onReject,
  loading,
}: {
  block: ConfirmationBlock;
  onConfirm: (actionId: string) => void;
  onReject: (actionId: string) => void;
  loading?: boolean;
}) {
  return (
    <div className="rounded-lg border border-warning/40 bg-warning-subtle/30 p-4">
      <p className="text-[13px] font-semibold text-foreground">Confirmation required</p>
      <p className="mt-1 text-[12px] text-muted-foreground">{block.toolName}</p>
      <pre className="mt-3 whitespace-pre-wrap rounded-md border border-border bg-background p-3 text-[12px]">
        {block.preview}
      </pre>
      <div className="mt-3 flex gap-2">
        <Button
          type="button"
          size="sm"
          variant="primary"
          loading={loading}
          onClick={() => onConfirm(block.actionId)}
        >
          Confirm
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={() => onReject(block.actionId)}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
