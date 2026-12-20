import type { Metadata } from "next";
import Link from "next/link";

import { getPublicListingSummariesByIds } from "@/lib/marketplace/queries";
import { formatPropertyPrice } from "@/lib/properties/domain";

export const metadata: Metadata = {
  title: "Compare properties",
};

export const dynamic = "force-dynamic";

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string }>;
}) {
  const { ids: raw } = await searchParams;
  const ids = (raw ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 4);

  const items = ids.length ? await getPublicListingSummariesByIds(ids) : [];

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-semibold text-foreground">Compare properties</h1>
      <p className="text-[14px] text-muted-foreground">
        Add up to four listings from property pages, then open this page to compare side by side.
      </p>
      {items.length === 0 ? (
        <p className="text-[14px] text-muted-foreground">No listings selected yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-[640px] w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-border">
                <th className="py-2 pr-4"> </th>
                {items.map((item) => (
                  <th key={item.id} className="py-2 px-2 font-semibold">
                    <Link href={`/listing/${item.id}`} className="text-brand hover:underline">
                      {item.title}
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <CompareRow label="Price" values={items.map((i) => formatPropertyPrice(i.price, i.currency) ?? "—")} />
              <CompareRow
                label="€/m²"
                values={items.map((i) => {
                  const p = Number(i.price);
                  const s = Number(i.sizeSqm);
                  if (!Number.isFinite(p) || !Number.isFinite(s) || s <= 0) return "—";
                  return `€${Math.round(p / s)}`;
                })}
              />
              <CompareRow label="City" values={items.map((i) => i.city ?? "—")} />
              <CompareRow label="Bedrooms" values={items.map((i) => String(i.bedrooms ?? "—"))} />
              <CompareRow label="Size m²" values={items.map((i) => i.sizeSqm ?? "—")} />
              <CompareRow label="Agency" values={items.map((i) => i.agency.name ?? "—")} />
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function CompareRow({ label, values }: { label: string; values: string[] }) {
  return (
    <tr className="border-b border-border/60">
      <td className="py-2 pr-4 font-medium text-muted-foreground">{label}</td>
      {values.map((v, i) => (
        <td key={i} className="py-2 px-2 tabular-nums">
          {v}
        </td>
      ))}
    </tr>
  );
}