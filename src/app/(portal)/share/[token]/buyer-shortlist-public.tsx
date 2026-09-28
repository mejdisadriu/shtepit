"use client";

import { useState } from "react";
import { toast } from "sonner";

import { submitShortlistFeedbackAction } from "@/app/(app)/[orgSlug]/agency/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatPropertyPrice } from "@/lib/properties/domain";

type Item = {
  itemId: string;
  title: string;
  city: string | null;
  price: string | null;
  currency: string;
  interest: string;
  buyerFeedback: string | null;
};

export function BuyerShortlistPublic({ token, title, items }: { token: string; title: string; items: Item[] }) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 text-[14px] text-muted-foreground">
        Mark each property so your agent knows what you think.
      </p>
      <ul className="mt-8 space-y-4">
        {items.map((item) => (
          <ShortlistItemCard key={item.itemId} token={token} item={item} />
        ))}
      </ul>
    </div>
  );
}

function ShortlistItemCard({ token, item }: { token: string; item: Item }) {
  const [interest, setInterest] = useState(item.interest);
  const [feedback, setFeedback] = useState(item.buyerFeedback ?? "");
  const [busy, setBusy] = useState(false);

  const price = formatPropertyPrice(item.price, item.currency);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-[16px]">{item.title}</CardTitle>
        <p className="text-[13px] text-muted-foreground">
          {item.city ?? "—"} · {price ?? "Price on request"}
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        <select
          value={interest}
          onChange={(e) => setInterest(e.target.value)}
          className="h-9 w-full rounded-[var(--radius-md)] border border-border bg-background px-2.5 text-[13px]"
        >
          <option value="unknown">Not sure yet</option>
          <option value="interested">Interested</option>
          <option value="maybe">Maybe</option>
          <option value="pass">Not for me</option>
        </select>
        <textarea
          rows={2}
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
          placeholder="Optional note to your agent"
          className="w-full rounded-[var(--radius-md)] border border-border bg-background px-3 py-2 text-[13px]"
        />
        <Button
          size="sm"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            const fd = new FormData();
            fd.set("token", token);
            fd.set("itemId", item.itemId);
            fd.set("interest", interest);
            fd.set("feedback", feedback);
            const result = await submitShortlistFeedbackAction(fd);
            setBusy(false);
            if (result.status === "success") toast.success(result.message);
            else toast.error(result.message);
          }}
        >
          Save feedback
        </Button>
      </CardContent>
    </Card>
  );
}
