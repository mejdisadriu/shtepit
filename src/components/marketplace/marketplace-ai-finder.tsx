"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Loader2, Sparkles, Wand2 } from "lucide-react";

import { LiquidGlassLayers } from "@/components/floating-actions/liquid-glass-layers";
import { useLiquidGlassSpot } from "@/components/floating-actions/use-liquid-glass-spot";
import { useFloatingActionsOptional } from "@/components/floating-actions/floating-actions-context";
import "@/components/floating-actions/floating-actions.css";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Alert } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import type {
  MarketplaceAiFinderResult,
  MarketplaceAiListingCard,
} from "@/lib/marketplace/ai-finder-types";
import { formatPropertyPrice, TRANSACTION_LABELS, type TransactionType } from "@/lib/properties/domain";
import { cn } from "@/lib/utils";

const QUICK_PROMPTS = [
  "Dua një 2+1 në Prishtinë deri 600€ me parking",
  "Banesa me qira në Prishtinë",
  "Shtëpi për shitje deri 180 mijë",
  "Afër qendrës, e mobiluar",
] as const;

import { getOrCreateMarketplaceAiSessionId } from "@/lib/marketplace/ai-search/session-id";

type ChatTurn = {
  role: "user" | "assistant";
  text: string;
  listings?: MarketplaceAiListingCard[];
};

export function MarketplaceAiFinderChip({ className = "" }: { className?: string }) {
  const floating = useFloatingActionsOptional();
  const { ref, glassHandlers } = useLiquidGlassSpot<HTMLButtonElement>();

  return (
    <button
      ref={ref}
      type="button"
      className={cn(
        "shtepit-ai-finder-chip nexa-liquid-glass nexa-liquid-glass--chip",
        className,
      )}
      onClick={() => floating?.openAiFinder()}
      aria-haspopup="dialog"
      {...glassHandlers}
    >
      <LiquidGlassLayers />
      <span className="shtepit-ai-finder-chip__orb" aria-hidden>
        <Sparkles className="size-3.5" strokeWidth={2.25} />
      </span>
      <span className="shtepit-ai-finder-chip__copy">
        <span className="shtepit-ai-finder-chip__title">
          <Wand2 className="size-3.5" strokeWidth={2.25} aria-hidden />
          AI finder
        </span>
        <span className="shtepit-ai-finder-chip__sub">Describe your dream home</span>
      </span>
    </button>
  );
}

export function MarketplaceAiFinderDialog({
  open,
  onOpenChange,
  aiConfigured,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  aiConfigured: boolean;
}) {
  const pathname = usePathname();
  const isMarketplace = pathname.startsWith("/");
  const formId = useId();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const { ref: dialogGlassRef, glassHandlers: dialogGlassHandlers } =
    useLiquidGlassSpot<HTMLDivElement>();

  const submit = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || busy) return;

    setError(null);
    setBusy(true);
    setTurns((prev) => [...prev, { role: "user", text: trimmed }]);
    setMessage("");

    try {
      const res = await fetch("/api/marketplace/ai/find", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: trimmed, sessionId: getOrCreateMarketplaceAiSessionId() }),
      });

      const data = (await res.json()) as MarketplaceAiFinderResult;

      if (data.status === "not_configured") {
        setError(data.message);
        setTurns((prev) => prev.slice(0, -1));
        return;
      }

      if (data.status === "error" || !res.ok) {
        setError("message" in data ? data.message : "Something went wrong.");
        return;
      }

      setTurns((prev) => [
        ...prev,
        { role: "assistant", text: data.reply, listings: data.listings },
      ]);
    } catch {
      setError("Could not reach the property finder.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        ref={dialogGlassRef}
        className={cn(
          "nexa-ai-finder-dialog nexa-liquid-glass nexa-liquid-glass--panel flex max-h-[min(88vh,720px)] max-w-[min(92vw,32rem)] flex-col overflow-hidden border-0 bg-transparent p-0 shadow-none sm:max-w-lg",
          isMarketplace && "nexa-ai-finder-dialog--marketplace",
        )}
        showClose
        {...dialogGlassHandlers}
      >
        <LiquidGlassLayers />
        <DialogHeader className="nexa-ai-finder-dialog__header relative z-[3] border-b border-border/60 pb-4">
          <div className="flex items-start gap-3 pr-8">
            <span className="nexa-ai-finder-dialog__badge" aria-hidden>
              <Sparkles className="size-4" />
            </span>
            <div>
              <DialogTitle className="text-base font-semibold tracking-tight">
                AI property finder
              </DialogTitle>
              <DialogDescription className="text-[13px] leading-relaxed">
                Tell us what you want — Claude searches live marketplace listings and
                suggests matches.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <DialogBody className="relative z-[3] flex min-h-0 flex-1 flex-col gap-4 overflow-hidden py-4">
          {!aiConfigured ? (
            <Alert tone="warning" title="AI not configured">
              Add <code className="text-[12px]">ANTHROPIC_API_KEY</code> from{" "}
              <a
                href="https://console.anthropic.com/"
                className="font-medium text-brand hover:underline"
                target="_blank"
                rel="noreferrer"
              >
                console.anthropic.com
              </a>{" "}
              to your server environment, then restart the dev server.
            </Alert>
          ) : null}

          <div className="nexa-ai-finder-dialog__thread min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
            {turns.length === 0 ? (
              <div className="space-y-3">
                <p className="text-[13px] text-muted-foreground">
                  Shkruaj në shqip ose anglisht — qyteti, qira/shitje, buxheti, dhoma, parking…
                </p>
                <div className="flex flex-wrap gap-2">
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      className="nexa-ai-finder-dialog__prompt"
                      disabled={!aiConfigured || busy}
                      onClick={() => void submit(prompt)}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {turns.map((turn, index) => (
              <div
                key={`${turn.role}-${index}`}
                className={cn(
                  "nexa-ai-finder-dialog__bubble",
                  turn.role === "user"
                    ? "nexa-ai-finder-dialog__bubble--user"
                    : "nexa-ai-finder-dialog__bubble--assistant",
                )}
              >
                <p className="whitespace-pre-wrap text-[13px] leading-relaxed">{turn.text}</p>
                {turn.listings && turn.listings.length > 0 ? (
                  <ul className="mt-3 space-y-2">
                    {turn.listings.map((listing) => {
                      const price =
                        formatPropertyPrice(listing.price, listing.currency) ??
                        "Price on request";
                      const tx =
                        TRANSACTION_LABELS[listing.transactionType as TransactionType] ??
                        listing.transactionType;
                      const specs = [
                        listing.bedrooms != null ? `${listing.bedrooms} bed` : null,
                        listing.bathrooms ? `${listing.bathrooms} bath` : null,
                        listing.sizeSqm ? `${listing.sizeSqm} m²` : null,
                      ]
                        .filter(Boolean)
                        .join(" · ");
                      return (
                        <li key={listing.id}>
                          <Link
                            href={listing.href}
                            className="nexa-ai-finder-dialog__listing"
                            onClick={() => onOpenChange(false)}
                          >
                            {listing.coverImageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={listing.coverImageUrl}
                                alt=""
                                className="nexa-ai-finder-dialog__listing-img"
                                loading="lazy"
                                decoding="async"
                              />
                            ) : (
                              <span className="nexa-ai-finder-dialog__listing-img nexa-ai-finder-dialog__listing-img--empty" />
                            )}
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[13px] font-semibold text-foreground">
                                {listing.title}
                              </span>
                              <span className="block truncate text-[11px] text-muted-foreground">
                                {listing.location}
                              </span>
                              {specs ? (
                                <span className="block truncate text-[10px] text-muted-foreground/90">
                                  {specs}
                                </span>
                              ) : null}
                              <span className="mt-0.5 block text-[12px] font-medium text-brand">
                                {price}
                                <span className="font-normal text-muted-foreground"> · {tx}</span>
                              </span>
                              {listing.matchReasons && listing.matchReasons.length > 0 ? (
                                <ul className="mt-1 space-y-0.5 text-[10px] leading-snug text-muted-foreground">
                                  {listing.matchReasons.map((reason) => (
                                    <li key={reason}>• {reason}</li>
                                  ))}
                                </ul>
                              ) : null}
                            </span>
                            <ArrowUpRight className="size-4 shrink-0 opacity-60" aria-hidden />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </div>
            ))}

            {busy ? (
              <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
                <Loader2 className="size-4 animate-spin" aria-hidden />
                Searching listings…
              </div>
            ) : null}
          </div>

          {error ? <Alert tone="danger">{error}</Alert> : null}

          <form
            id={formId}
            className="shrink-0 space-y-2 border-t border-border/60 pt-3"
            onSubmit={(event) => {
              event.preventDefault();
              void submit(message);
            }}
          >
            <Textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="p.sh. Dua një 2+1 në Prishtinë deri 600€ me parking dhe ballkon…"
              rows={2}
              disabled={!aiConfigured || busy}
              className="min-h-[4.5rem] resize-none text-[13px]"
            />
            <Button
              type="submit"
              className="nexa-ai-finder-dialog__submit w-full"
              disabled={!aiConfigured || busy || !message.trim()}
              loading={busy}
            >
              Find properties
            </Button>
          </form>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
