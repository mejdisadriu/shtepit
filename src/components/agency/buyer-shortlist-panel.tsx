"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";

import { createBuyerShortlistAction } from "@/app/(app)/[orgSlug]/agency/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { MatchListItem } from "@/lib/matching/match-list-item";
import { formatPropertyPrice } from "@/lib/properties/domain";

export function BuyerShortlistPanel({
  orgSlug,
  clientId,
  clientName,
  matches,
  canShare,
}: {
  orgSlug: string;
  clientId: string;
  clientName: string;
  matches: MatchListItem[];
  canShare: boolean;
}) {
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [title, setTitle] = useState(`${clientName.split(" ")[0] ?? "Buyer"} shortlist`);
  const [busy, setBusy] = useState(false);
  const [lastUrl, setLastUrl] = useState<string | null>(null);

  const sorted = useMemo(
    () => [...matches].sort((a, b) => b.score - a.score),
    [matches],
  );

  if (!canShare) return null;

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectTop(n: number) {
    setSelected(new Set(sorted.slice(0, n).map((m) => m.property.id)));
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-[15px]">Share shortlist with buyer</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-[13px] text-muted-foreground">
          Zgjidh pronat nga match-et dhe krijo link publik — blerësi shënon interested / maybe / pass.
        </p>
        {sorted.length === 0 ? (
          <p className="text-[13px] text-muted-foreground">S’ka match-e ende — përditëso kërkesat ose listimet.</p>
        ) : (
          <>
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="secondary" onClick={() => selectTop(3)}>
                Top 3
              </Button>
              <Button type="button" size="sm" variant="secondary" onClick={() => selectTop(5)}>
                Top 5
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setSelected(new Set(sorted.map((m) => m.property.id)))}
              >
                Select all
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
                Clear
              </Button>
            </div>
            <ul className="max-h-56 space-y-2 overflow-y-auto rounded-md border border-border p-2">
              {sorted.map((m) => (
                <li key={m.id}>
                  <label className="flex cursor-pointer items-start gap-2 text-[13px]">
                    <input
                      type="checkbox"
                      className="mt-1"
                      checked={selected.has(m.property.id)}
                      onChange={() => toggle(m.property.id)}
                    />
                    <span>
                      <span className="font-medium">{m.property.title}</span>
                      <span className="text-muted-foreground">
                        {" "}
                        · {m.property.city ?? "—"} ·{" "}
                        {formatPropertyPrice(m.property.price, m.property.currency) ?? "—"} · score{" "}
                        {Math.round(m.score)}
                      </span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </>
        )}
        <Field label="Shortlist title">
          {({ id }) => (
            <Input id={id} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
          )}
        </Field>
        <Button
          size="sm"
          disabled={busy || selected.size === 0}
          onClick={async () => {
            setBusy(true);
            const fd = new FormData();
            fd.set("orgSlug", orgSlug);
            fd.set("clientId", clientId);
            fd.set("title", title);
            for (const id of selected) fd.append("propertyId", id);
            const result = await createBuyerShortlistAction(fd);
            setBusy(false);
            if (result.status === "success" && result.url) {
              setLastUrl(result.url);
              toast.success(result.message);
              try {
                await navigator.clipboard.writeText(result.url);
                toast.message("Link copied to clipboard");
              } catch {
                /* clipboard optional */
              }
            } else if (result.status === "error") toast.error(result.message);
          }}
        >
          Create share link ({selected.size})
        </Button>
        {lastUrl ? (
          <p className="break-all text-[12px] text-muted-foreground">
            Last link:{" "}
            <a href={lastUrl} className="text-brand hover:underline" target="_blank" rel="noreferrer">
              {lastUrl}
            </a>
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
