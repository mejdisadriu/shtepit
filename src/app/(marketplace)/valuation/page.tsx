import type { Metadata } from "next";

import { ValuationWizard } from "@/components/marketplace/valuation-wizard";

export const metadata: Metadata = {
  title: "Property valuation",
  description: "Indicative estimate from live marketplace comparables.",
};

export default function ValuationPage() {
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-semibold text-foreground">Property valuation</h1>
      <ValuationWizard />
    </div>
  );
}