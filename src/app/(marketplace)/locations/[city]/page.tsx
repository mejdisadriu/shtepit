import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { getCityMarketSnapshot } from "@/lib/market-intelligence/public-market";
import { resolveKosovoCity } from "@/lib/geo/kosovo-cities";
import { marketplaceSchemaPageGuard } from "@/lib/marketplace/schema-page-guard";
import { marketplaceQueryString } from "@/lib/validation/marketplace";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ city: string }>;
}): Promise<Metadata> {
  const { city: raw } = await params;
  const city = resolveKosovoCity(decodeURIComponent(raw));
  if (!city) return { title: "Location" };
  return {
    title: `${city} — properties & market`,
    description: `Browse and analyze asking prices for ${city} on Shtëpit.`,
  };
}

export default async function LocationPage({ params }: { params: Promise<{ city: string }> }) {
  const blocked = await marketplaceSchemaPageGuard();
  if (blocked) return blocked;

  const { city: raw } = await params;
  const city = resolveKosovoCity(decodeURIComponent(raw));
  if (!city) notFound();

  const { overview: cityOverview, trends } = await getCityMarketSnapshot(city);
  const saleHref = `/${marketplaceQueryString({
    q: "",
    city,
    transactionType: "sale",
    sort: "newest",
    dir: "desc",
    page: 1,
    pageSize: 12,
    view: "grid",
    luxury: undefined,
  })}`;
  const rentHref = `/${marketplaceQueryString({
    q: "",
    city,
    transactionType: "rent",
    sort: "newest",
    dir: "desc",
    page: 1,
    pageSize: 12,
    view: "grid",
    luxury: undefined,
  })}`;

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="font-display text-3xl font-semibold text-foreground">{city}</h1>
        <p className="text-[15px] text-muted-foreground">
          {cityOverview.totalActiveListings} active listings in this city. {cityOverview.disclaimer}
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link href={saleHref} className="rounded-full bg-brand px-4 py-2 text-[13px] font-semibold text-brand-foreground">
            Properties for sale
          </Link>
          <Link href={rentHref} className="rounded-full border border-border px-4 py-2 text-[13px] font-semibold">
            Rentals
          </Link>
          <Link href="/market" className="text-[13px] font-semibold text-brand hover:underline">
            National market data
          </Link>
        </div>
      </header>

      {trends.length > 0 ? (
        <section>
          <h2 className="font-display text-lg font-semibold">Asking €/m² by month (snapshots)</h2>
          <ul className="mt-3 space-y-1 text-[13px] tabular-nums text-muted-foreground">
            {trends.map((t) => (
              <li key={t.month}>
                {t.month}: €{t.avgPricePerSqm?.toFixed(0) ?? "—"} (n={t.sampleSize})
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <p className="text-[13px] text-muted-foreground">
          Price trend chart will appear when enough price snapshots exist for this city.
        </p>
      )}
    </div>
  );
}