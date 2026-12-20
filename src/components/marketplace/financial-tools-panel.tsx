"use client";

import { useMemo, useState } from "react";

import {
  calculateAffordability,
  calculateInvestmentReturn,
  calculateMortgage,
  calculateRentalYield,
} from "@/lib/financial/calculators";

function Num({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <label className="block space-y-1 text-[13px]">
      <span className="font-medium text-foreground">{label}</span>
      <input
        type="number"
        className="h-10 w-full rounded-md border border-border bg-background px-3 tabular-nums"
        value={Number.isFinite(value) ? value : 0}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

export function FinancialToolsPanel() {
  const [tab, setTab] = useState<"mortgage" | "yield" | "invest" | "afford">("mortgage");

  const [price, setPrice] = useState(120_000);
  const [down, setDown] = useState(20_000);
  const [rate, setRate] = useState(5.5);
  const [years, setYears] = useState(20);
  const [rent, setRent] = useState(450);
  const [expenses, setExpenses] = useState(1200);
  const [income, setIncome] = useState(900);
  const [debts, setDebts] = useState(200);

  const mortgage = useMemo(
    () => calculateMortgage({ propertyPrice: price, downPayment: down, annualInterestRate: rate, loanTermYears: years }),
    [price, down, rate, years],
  );
  const yieldResult = useMemo(
    () => calculateRentalYield({ purchasePrice: price, monthlyRent: rent, annualExpenses: expenses }),
    [price, rent, expenses],
  );
  const invest = useMemo(
    () =>
      calculateInvestmentReturn({
        purchasePrice: price,
        acquisitionCosts: 3000,
        renovationCosts: 0,
        monthlyRent: rent,
        annualOperatingExpenses: expenses,
      }),
    [price, rent, expenses],
  );
  const afford = useMemo(
    () =>
      calculateAffordability({
        monthlyIncome: income,
        monthlyDebts: debts,
        maxPaymentSharePct: 35,
        annualInterestRate: rate,
        loanTermYears: years,
        downPayment: down,
      }),
    [income, debts, rate, years, down],
  );

  return (
    <div className="space-y-6">
      <p className="text-[14px] text-muted-foreground">
        Educational calculators only — not a bank offer or financial advice.
      </p>
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["mortgage", "Mortgage"],
            ["yield", "Rental yield"],
            ["invest", "Investment"],
            ["afford", "Affordability"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`rounded-full px-4 py-2 text-[13px] font-semibold ${
              tab === id ? "bg-brand text-brand-foreground" : "bg-muted text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "mortgage" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Num label="Property price (€)" value={price} onChange={setPrice} />
          <Num label="Down payment (€)" value={down} onChange={setDown} />
          <Num label="Interest rate (%)" value={rate} onChange={setRate} />
          <Num label="Loan term (years)" value={years} onChange={setYears} />
          <div className="sm:col-span-2 rounded-xl border border-border bg-surface-raised p-4 text-[14px] tabular-nums">
            <p>Loan: €{mortgage.loanAmount.toFixed(0)}</p>
            <p className="mt-1 font-semibold">Monthly payment: €{mortgage.monthlyPayment.toFixed(2)}</p>
            <p className="mt-1 text-muted-foreground">Total interest: €{mortgage.totalInterest.toFixed(0)}</p>
          </div>
        </div>
      ) : null}

      {tab === "yield" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Num label="Purchase price (€)" value={price} onChange={setPrice} />
          <Num label="Monthly rent (€)" value={rent} onChange={setRent} />
          <Num label="Annual expenses (€)" value={expenses} onChange={setExpenses} />
          <div className="sm:col-span-2 rounded-xl border border-border p-4 text-[14px]">
            <p>Gross yield: {yieldResult.grossYieldPct.toFixed(2)}%</p>
            <p className="mt-1 font-semibold">Net yield: {yieldResult.netYieldPct.toFixed(2)}%</p>
          </div>
        </div>
      ) : null}

      {tab === "invest" ? (
        <div className="rounded-xl border border-border p-4 text-[14px]">
          <p>Total invested: €{invest.totalInvested.toFixed(0)}</p>
          <p className="mt-1">Annual net income: €{invest.annualNetIncome.toFixed(0)}</p>
          <p className="mt-1 font-semibold">Cash-on-cash return: {invest.cashOnCashReturnPct.toFixed(2)}%</p>
        </div>
      ) : null}

      {tab === "afford" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Num label="Monthly income (€)" value={income} onChange={setIncome} />
          <Num label="Monthly debts (€)" value={debts} onChange={setDebts} />
          <Num label="Down payment (€)" value={down} onChange={setDown} />
          <Num label="Interest rate (%)" value={rate} onChange={setRate} />
          <div className="sm:col-span-2 rounded-xl border border-border p-4 text-[14px]">
            <p>Affordable payment (35% rule): €{afford.affordableMonthlyPayment.toFixed(0)}/mo</p>
            <p className="mt-1 font-semibold">
              Estimated affordable price: €{afford.estimatedAffordablePrice.toFixed(0)}
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}