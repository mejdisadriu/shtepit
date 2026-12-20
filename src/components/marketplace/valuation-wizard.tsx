"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { KOSOVO_CITIES_POPULAR } from "@/lib/geo/kosovo-cities";
import { PROPERTY_TYPES, PROPERTY_TYPE_LABELS } from "@/lib/crm/domain";

type ValuationResponse = {
  sufficient: boolean;
  sampleSize: number;
  disclaimer: string;
  insight: {
    ready?: boolean;
    city?: { sampleSize?: number; avgPricePerSqm?: number | null; notEnoughData?: true };
  };
};

export function ValuationWizard() {
  const [step, setStep] = useState(0);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<ValuationResponse | null>(null);
  const [form, setForm] = useState({
    city: "Prishtinë",
    neighborhood: "",
    propertyType: "apartment",
    transactionType: "sale" as "sale" | "rent",
    sizeSqm: 75,
    bedrooms: 2,
    price: "",
    email: "",
  });

  async function submit() {
    setPending(true);
    setResult(null);
    try {
      const res = await fetch("/api/marketplace/valuation", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...form,
          price: form.price ? Number(form.price) : undefined,
        }),
      });
      if (!res.ok) throw new Error("fail");
      setResult((await res.json()) as ValuationResponse);
      setStep(3);
    } catch {
      setResult({
        sufficient: false,
        sampleSize: 0,
        disclaimer: "Request failed.",
        insight: {},
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <p className="text-[14px] text-muted-foreground">
        Multi-step indicative estimate from live marketplace asking prices. Not a certified appraisal.
      </p>

      {step === 0 ? (
        <div className="space-y-4">
          <label className="block text-[13px]">
            <span className="font-medium">City</span>
            <select
              className="mt-1 h-10 w-full rounded-md border border-border bg-background px-3"
              value={form.city}
              onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
            >
              {KOSOVO_CITIES_POPULAR.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-[13px]">
            <span className="font-medium">Neighborhood (optional)</span>
            <input
              className="mt-1 h-10 w-full rounded-md border border-border px-3"
              value={form.neighborhood}
              onChange={(e) => setForm((f) => ({ ...f, neighborhood: e.target.value }))}
            />
          </label>
          <Button type="button" onClick={() => setStep(1)}>
            Continue
          </Button>
        </div>
      ) : null}

      {step === 1 ? (
        <div className="space-y-4">
          <label className="block text-[13px]">
            <span className="font-medium">Property type</span>
            <select
              className="mt-1 h-10 w-full rounded-md border border-border bg-background px-3"
              value={form.propertyType}
              onChange={(e) => setForm((f) => ({ ...f, propertyType: e.target.value }))}
            >
              {PROPERTY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {PROPERTY_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-[13px]">
            <span className="font-medium">Size (m²)</span>
            <input
              type="number"
              className="mt-1 h-10 w-full rounded-md border border-border px-3"
              value={form.sizeSqm}
              onChange={(e) => setForm((f) => ({ ...f, sizeSqm: Number(e.target.value) }))}
            />
          </label>
          <label className="block text-[13px]">
            <span className="font-medium">Bedrooms</span>
            <input
              type="number"
              className="mt-1 h-10 w-full rounded-md border border-border px-3"
              value={form.bedrooms}
              onChange={(e) => setForm((f) => ({ ...f, bedrooms: Number(e.target.value) }))}
            />
          </label>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={() => setStep(0)}>
              Back
            </Button>
            <Button type="button" onClick={() => setStep(2)}>
              Continue
            </Button>
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="space-y-4">
          <label className="block text-[13px]">
            <span className="font-medium">Your asking price (optional, for comparison)</span>
            <input
              className="mt-1 h-10 w-full rounded-md border border-border px-3"
              value={form.price}
              onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
            />
          </label>
          <label className="block text-[13px]">
            <span className="font-medium">Email (optional, to save estimate)</span>
            <input
              type="email"
              className="mt-1 h-10 w-full rounded-md border border-border px-3"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            />
          </label>
          <ValuationStepActions step={step} setStep={setStep} pending={pending} onSubmit={submit} />
        </div>
      ) : null}

      {step === 3 && result ? (
        <div className="space-y-3">
          {result.sufficient ? (
            <Alert tone="success" title="Indicative range available">
              Based on {result.sampleSize} active comparable listings.
              {result.insight.city &&
              "avgPricePerSqm" in result.insight.city &&
              result.insight.city.avgPricePerSqm != null ? (
                <p className="mt-2 tabular-nums">
                  Avg. asking €{Number(result.insight.city.avgPricePerSqm).toFixed(0)}/m² in this segment.
                </p>
              ) : null}
            </Alert>
          ) : (
            <Alert tone="warning" title="Not enough comparable data">
              We need at least three similar active listings in this area to show a range.
            </Alert>
          )}
          <p className="text-[12px] text-muted-foreground">{result.disclaimer}</p>
          <Button type="button" variant="secondary" onClick={() => setStep(0)}>
            Start over
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function ValuationStepActions({
  step,
  setStep,
  pending,
  onSubmit,
}: {
  step: number;
  setStep: (n: number) => void;
  pending: boolean;
  onSubmit: () => void;
}) {
  return (
    <div className="flex gap-2">
      <Button type="button" variant="secondary" onClick={() => setStep(step - 1)}>
        Back
      </Button>
      <Button type="button" loading={pending} onClick={() => void onSubmit()}>
        Get estimate
      </Button>
    </div>
  );
}