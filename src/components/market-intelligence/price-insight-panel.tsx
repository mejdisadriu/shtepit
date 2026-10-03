"use client";

import { useEffect, useMemo, useState, useTransition } from "react";

import { fetchPriceInsightAction } from "@/app/(app)/[orgSlug]/properties/price-insight-actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  formatComparisonLabel,
  type PriceInsightResult,
  type PriceInsightSegment,
} from "@/lib/market-intelligence/domain";
import { formatPropertyPrice } from "@/lib/properties/domain";

function SegmentBlock({
  segment,
  currency,
}: {
  segment: PriceInsightSegment;
  currency: string;
}) {
  if ("notEnoughData" in segment && segment.notEnoughData) {
    return (
      <div className="rounded-md border border-border/60 bg-muted/20 px-3 py-2 text-[13px] text-muted-foreground">
        <p className="font-medium text-foreground">{segment.scopeLabel}</p>
        <p className="mt-1">Not enough data yet (need at least 3 comparable public listings).</p>
      </div>
    );
  }

  const data = segment as Extract<PriceInsightSegment, { sampleSize: number }>;

  return (
    <div className="rounded-md border border-border/60 px-3 py-2 text-[13px]">
      <p className="font-medium">{segment.scopeLabel}</p>
      <p className="mt-1 text-muted-foreground">
        Based on {data.sampleSize} comparable listings
      </p>
      <p className="mt-2">
        Avg price:{" "}
        <span className="font-medium text-foreground">
          {formatPropertyPrice(String(data.avgPrice), currency) ?? "—"}
        </span>
      </p>
      {data.avgPricePerSqm !== null ? (
        <p>
          Avg per m²:{" "}
          <span className="font-medium text-foreground">
            {formatPropertyPrice(String(Math.round(data.avgPricePerSqm)), currency) ?? "—"}
          </span>
        </p>
      ) : null}
      {data.comparison && data.comparisonPercent !== null ? (
        <p className="mt-2 text-brand">
          {formatComparisonLabel(data.comparison, data.comparisonPercent)}
        </p>
      ) : null}
    </div>
  );
}

export function PriceInsightPanelStatic({
  insight,
}: {
  insight: PriceInsightResult;
}) {
  return <PriceInsightPanelBody insight={insight} />;
}

export function PriceInsightPanelLive({
  orgSlug,
  city,
  propertyType,
  transactionType,
  currency,
  neighborhood,
  price,
  excludePropertyId,
}: {
  orgSlug: string;
  city: string;
  propertyType: string;
  transactionType: string;
  currency: string;
  neighborhood: string;
  price: string;
  excludePropertyId?: string;
}) {
  const [insight, setInsight] = useState<PriceInsightResult | null>(null);
  const [pending, startTransition] = useTransition();

  const key = useMemo(
    () =>
      [city, propertyType, transactionType, currency, neighborhood, price, excludePropertyId].join(
        "|",
      ),
    [city, propertyType, transactionType, currency, neighborhood, price, excludePropertyId],
  );

  const missingFieldsInsight = useMemo((): PriceInsightResult | null => {
    if (city.trim() && propertyType.trim() && transactionType.trim()) return null;
    return {
      ready: false,
      missingFields: ["city", "propertyType", "transactionType"].filter((f) => {
        if (f === "city") return !city.trim();
        if (f === "propertyType") return !propertyType.trim();
        return !transactionType.trim();
      }),
      currency: currency || "EUR",
      city: null,
      neighborhood: null,
    };
  }, [city, propertyType, transactionType, currency]);

  useEffect(() => {
    if (missingFieldsInsight) return;

    const handle = window.setTimeout(() => {
      startTransition(async () => {
        const result = await fetchPriceInsightAction(orgSlug, {
          city,
          propertyType,
          transactionType,
          currency: currency || "EUR",
          neighborhood,
          price,
          excludePropertyId,
        });
        setInsight(result);
      });
    }, 350);

    return () => window.clearTimeout(handle);
  }, [orgSlug, key, city, propertyType, transactionType, currency, neighborhood, price, excludePropertyId, missingFieldsInsight]);

  const displayedInsight = missingFieldsInsight ?? insight;

  if (!displayedInsight) {
    return (
      <Card className="border-border/80">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Market price insight</CardTitle>
        </CardHeader>
        <CardContent className="text-[13px] text-muted-foreground">
          {pending ? "Loading comparables…" : "Set city, type, and transaction to compare."}
        </CardContent>
      </Card>
    );
  }

  return <PriceInsightPanelBody insight={displayedInsight} loading={pending} />;
}

export function PriceInsightPanelBody({
  insight,
  loading,
}: {
  insight: PriceInsightResult;
  loading?: boolean;
}) {
  if (!insight.ready) {
    return (
      <Card className="border-border/80">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Market price insight</CardTitle>
        </CardHeader>
        <CardContent className="text-[13px] text-muted-foreground">
          Add city, property type, and transaction type to see public marketplace comparables.
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border/80">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Market price insight</CardTitle>
        <p className="text-[12px] font-normal text-muted-foreground">
          From active, marketplace-visible listings across Shtëpit ({insight.currency} only).
          {loading ? " Updating…" : null}
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        {insight.city ? <SegmentBlock segment={insight.city} currency={insight.currency} /> : null}
        {insight.neighborhood ? (
          <SegmentBlock segment={insight.neighborhood} currency={insight.currency} />
        ) : null}
      </CardContent>
    </Card>
  );
}

export function PriceInsightFormWatcher({
  orgSlug,
  formId,
}: {
  orgSlug: string;
  formId: string;
}) {
  const [fields, setFields] = useState({
    city: "",
    propertyType: "",
    transactionType: "sale",
    currency: "EUR",
    neighborhood: "",
    price: "",
  });

  useEffect(() => {
    const form = document.getElementById(formId);
    if (!form) return;

    const read = () => {
      const fd = new FormData(form as HTMLFormElement);
      setFields({
        city: String(fd.get("city") ?? ""),
        propertyType: String(fd.get("propertyType") ?? ""),
        transactionType: String(fd.get("transactionType") ?? "sale"),
        currency: String(fd.get("currency") ?? "EUR"),
        neighborhood: String(fd.get("neighborhood") ?? ""),
        price: String(fd.get("price") ?? ""),
      });
    };

    read();
    form.addEventListener("input", read);
    form.addEventListener("change", read);
    return () => {
      form.removeEventListener("input", read);
      form.removeEventListener("change", read);
    };
  }, [formId]);

  return (
    <PriceInsightPanelLive
      orgSlug={orgSlug}
      {...fields}
    />
  );
}