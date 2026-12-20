"use client";

import { useMemo, useState } from "react";

function formatEur(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(value);
}

function MortgageCalculator() {
  const [price, setPrice] = useState("150000");
  const [downPct, setDownPct] = useState("20");
  const [rate, setRate] = useState("4.5");
  const [years, setYears] = useState("25");

  const monthly = useMemo(() => {
    const p = Number(price);
    const d = Number(downPct) / 100;
    const annual = Number(rate) / 100;
    const n = Number(years) * 12;
    if (!Number.isFinite(p) || !Number.isFinite(d) || !Number.isFinite(annual) || n <= 0) {
      return null;
    }
    const principal = p * (1 - d);
    if (principal <= 0) return 0;
    const r = annual / 12;
    if (r === 0) return principal / n;
    return (principal * r * (1 + r) ** n) / ((1 + r) ** n - 1);
  }, [price, downPct, rate, years]);

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-surface/80 p-5">
      <h3 className="font-display text-lg font-semibold text-foreground">Mortgage estimate</h3>
      <p className="text-[13px] text-muted-foreground">
        Indicative monthly payment — not a loan offer. Adjust inputs for your scenario.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-[12px] font-medium text-muted-foreground">
          Property price (EUR)
          <input
            type="number"
            min={0}
            className="h-10 w-full rounded-md border border-border bg-input px-3 text-sm text-foreground"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </label>
        <label className="space-y-1 text-[12px] font-medium text-muted-foreground">
          Down payment (%)
          <input
            type="number"
            min={0}
            max={100}
            className="h-10 w-full rounded-md border border-border bg-input px-3 text-sm text-foreground"
            value={downPct}
            onChange={(e) => setDownPct(e.target.value)}
          />
        </label>
        <label className="space-y-1 text-[12px] font-medium text-muted-foreground">
          Annual rate (%)
          <input
            type="number"
            min={0}
            step="0.1"
            className="h-10 w-full rounded-md border border-border bg-input px-3 text-sm text-foreground"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
          />
        </label>
        <label className="space-y-1 text-[12px] font-medium text-muted-foreground">
          Term (years)
          <input
            type="number"
            min={1}
            max={40}
            className="h-10 w-full rounded-md border border-border bg-input px-3 text-sm text-foreground"
            value={years}
            onChange={(e) => setYears(e.target.value)}
          />
        </label>
      </div>
      <p className="text-[15px] font-semibold text-foreground tabular-nums">
        Est. monthly: {monthly == null ? "—" : formatEur(monthly)}
      </p>
    </div>
  );
}

function PricePerSqmCalculator() {
  const [price, setPrice] = useState("120000");
  const [sqm, setSqm] = useState("85");

  const perSqm = useMemo(() => {
    const p = Number(price);
    const s = Number(sqm);
    if (!Number.isFinite(p) || !Number.isFinite(s) || s <= 0) return null;
    return p / s;
  }, [price, sqm]);

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-surface/80 p-5">
      <h3 className="font-display text-lg font-semibold text-foreground">Price per m²</h3>
      <p className="text-[13px] text-muted-foreground">Compare listings on a like-for-like size basis.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-[12px] font-medium text-muted-foreground">
          Price (EUR)
          <input
            type="number"
            min={0}
            className="h-10 w-full rounded-md border border-border bg-input px-3 text-sm text-foreground"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </label>
        <label className="space-y-1 text-[12px] font-medium text-muted-foreground">
          Size (m²)
          <input
            type="number"
            min={1}
            className="h-10 w-full rounded-md border border-border bg-input px-3 text-sm text-foreground"
            value={sqm}
            onChange={(e) => setSqm(e.target.value)}
          />
        </label>
      </div>
      <p className="text-[15px] font-semibold text-foreground tabular-nums">
        {perSqm == null ? "—" : `${formatEur(perSqm)} / m²`}
      </p>
    </div>
  );
}

export function MarketplaceToolsSection() {
  return (
    <section className="shtepit-section" aria-labelledby="tools-heading">
      <div className="shtepit-section__intro">
        <h2 id="tools-heading" className="shtepit-section__title">
          Buying tools
        </h2>
        <p className="shtepit-section__lede">
          Quick calculators to stress-test budget and compare value — no signup required.
        </p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <MortgageCalculator />
        <PricePerSqmCalculator />
      </div>
    </section>
  );
}