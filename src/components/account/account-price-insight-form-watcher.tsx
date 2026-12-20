"use client";

import { useEffect, useMemo, useState, useTransition } from "react";

import { fetchAccountPriceInsightAction } from "@/app/(consumer-account)/account/actions";
import { PriceInsightPanelBody } from "@/components/market-intelligence/price-insight-panel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { PriceInsightResult } from "@/lib/market-intelligence/domain";

export function AccountPriceInsightFormWatcher({
  propertyId,
  formId,
}: {
  propertyId: string;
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
  const [insight, setInsight] = useState<PriceInsightResult | null>(null);
  const [pending, startTransition] = useTransition();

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

  const key = useMemo(
    () =>
      [
        propertyId,
        fields.city,
        fields.propertyType,
        fields.transactionType,
        fields.currency,
        fields.neighborhood,
        fields.price,
      ].join("|"),
    [propertyId, fields],
  );

  const missingFieldsInsight = useMemo((): PriceInsightResult | null => {
    if (fields.city.trim() && fields.propertyType.trim() && fields.transactionType.trim()) {
      return null;
    }
    return {
      ready: false,
      missingFields: ["city", "propertyType", "transactionType"].filter((f) => {
        if (f === "city") return !fields.city.trim();
        if (f === "propertyType") return !fields.propertyType.trim();
        return !fields.transactionType.trim();
      }),
      currency: fields.currency || "EUR",
      city: null,
      neighborhood: null,
    };
  }, [fields]);

  useEffect(() => {
    if (missingFieldsInsight) return;

    const handle = window.setTimeout(() => {
      startTransition(async () => {
        const result = await fetchAccountPriceInsightAction({
          propertyId,
          city: fields.city,
          propertyType: fields.propertyType,
          transactionType: fields.transactionType,
          currency: fields.currency || "EUR",
          neighborhood: fields.neighborhood,
          price: fields.price,
        });
        setInsight(result);
      });
    }, 350);

    return () => window.clearTimeout(handle);
  }, [key, missingFieldsInsight, propertyId, fields]);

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
