import { notFound } from "next/navigation";

import { PageHeader } from "@/components/ui/misc";
import { Alert } from "@/components/ui/feedback";
import { canReadMarketIntelligence } from "@/lib/market-intelligence/authorization";
import { getOrgMarketOverview } from "@/lib/market-intelligence/org-overview";
import {
  PROPERTY_TYPE_LABELS,
  TRANSACTION_LABELS,
  formatPropertyPrice,
} from "@/lib/properties/domain";
import type { PropertyType } from "@/lib/crm/domain";
import type { TransactionType } from "@/lib/properties/domain";
import { requireOrg } from "@/lib/authz/guards";

export default async function MarketIntelligencePage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  const context = await requireOrg(orgSlug, "market_intelligence:read");
  if (!canReadMarketIntelligence(context.role)) notFound();

  const rows = await getOrgMarketOverview(context.organization.id);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <PageHeader
        title="Market intelligence"
        description="Current snapshot averages from public marketplace listings — not historical trends."
      />

      <Alert tone="info" title="Snapshot only (v1)" className="mb-6">
        These figures reflect today&apos;s active, marketplace-visible listings on Shtëpit. We do not
        store price history yet, so trend charts and time-series comparisons are not available. A
        future phase will add price snapshots over time.
      </Alert>

      {rows.length === 0 ? (
        <p className="text-[13px] text-muted-foreground">
          Add active listings with city and property type to see segments here.
        </p>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-border bg-muted/40 text-[12px] uppercase text-muted-foreground">
              <tr>
                <th className="px-3 py-2">Area</th>
                <th className="px-3 py-2">Type</th>
                <th className="px-3 py-2">Transaction</th>
                <th className="px-3 py-2">Avg price</th>
                <th className="px-3 py-2">Avg / m²</th>
                <th className="px-3 py-2">Sample</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => {
                const area = row.neighborhood
                  ? `${row.city} · ${row.neighborhood}`
                  : row.city;
                return (
                  <tr key={i} className="border-b border-border/60 last:border-0">
                    <td className="px-3 py-2">{area}</td>
                    <td className="px-3 py-2">
                      {PROPERTY_TYPE_LABELS[row.propertyType as PropertyType] ?? row.propertyType}
                    </td>
                    <td className="px-3 py-2">
                      {TRANSACTION_LABELS[row.transactionType as TransactionType] ?? row.transactionType}
                    </td>
                    <td className="px-3 py-2">
                      {row.notEnoughData
                        ? "Not enough data"
                        : formatPropertyPrice(String(row.avgPrice), row.currency) ?? "—"}
                    </td>
                    <td className="px-3 py-2">
                      {row.notEnoughData || row.avgPricePerSqm === null
                        ? "—"
                        : formatPropertyPrice(String(Math.round(row.avgPricePerSqm)), row.currency)}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {row.notEnoughData ? `< 3` : row.sampleSize}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
