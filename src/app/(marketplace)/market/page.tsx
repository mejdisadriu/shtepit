import type { Metadata } from "next";
import Link from "next/link";

import { getPublicMarketOverview } from "@/lib/market-intelligence/public-market";
import { KOSOVO_CITIES_POPULAR } from "@/lib/geo/kosovo-cities";

export const metadata: Metadata = {
  title: "Real estate market intelligence",
  description: "Asking-price statistics from active Shtëpit listings in Kosovo.",
};

export const dynamic = "force-dynamic";

export default async function MarketPage() {
  const overview = await getPublicMarketOverview();

  return (
    <div className="space-y-10">
      <header className="space-y-3">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground">
          Market intelligence
        </h1>
        <p className="max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
          Live overview from {overview.totalActiveListings} active listings across{" "}
          {overview.totalAgencies} participating agencies. {overview.disclaimer}
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="For sale" value={overview.saleCount} />
        <Stat label="For rent" value={overview.rentCount} />
        <Stat label="Agencies" value={overview.totalAgencies} />
      </div>

      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold">Explore by city</h2>
        <ul className="flex flex-wrap gap-2">
          {KOSOVO_CITIES_POPULAR.map((city) => (
            <li key={city}>
              <Link
                href={`/locations/${encodeURIComponent(city)}`}
                className="rounded-full border border-border bg-surface-raised px-4 py-2 text-[13px] font-medium hover:border-brand"
              >
                {city}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {overview.segments.length > 0 ? (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-semibold">Segments (≥3 listings)</h2>
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="min-w-full text-left text-[13px]">
              <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">City</th>
                  <th className="px-4 py-3">Area</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Tx</th>
                  <th className="px-4 py-3">n</th>
                  <th className="px-4 py-3">Avg €/m²</th>
                </tr>
              </thead>
              <tbody>
                {overview.segments.map((seg, i) => (
                  <tr key={i} className="border-b border-border/60 last:border-0">
                    <td className="px-4 py-2">{seg.city ?? "—"}</td>
                    <td className="px-4 py-2">{seg.neighborhood ?? "—"}</td>
                    <td className="px-4 py-2">{seg.propertyType ?? "—"}</td>
                    <td className="px-4 py-2">{seg.transactionType}</td>
                    <td className="px-4 py-2 tabular-nums">{seg.sampleSize}</td>
                    <td className="px-4 py-2 tabular-nums">
                      {seg.avgPricePerSqm != null ? `€${seg.avgPricePerSqm.toFixed(0)}` : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <p className="text-[14px] text-muted-foreground">
          Not enough grouped listings yet to show segment averages.
        </p>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-border bg-surface-raised p-5">
      <p className="text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-foreground">{value}</p>
    </div>
  );
}