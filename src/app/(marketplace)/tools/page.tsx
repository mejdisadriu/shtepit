import type { Metadata } from "next";

import { FinancialToolsPanel } from "@/components/marketplace/financial-tools-panel";

export const metadata: Metadata = {
  title: "Financial tools",
};

export default function ToolsPage() {
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-semibold text-foreground">Financial tools</h1>
      <FinancialToolsPanel />
    </div>
  );
}