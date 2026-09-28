import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getDb } from "@/lib/db/client";
import { loadOwnerPortalByToken } from "@/lib/agency/portals";
import { formatAddress, formatPropertyPrice } from "@/lib/properties/domain";
import { formatDateTime } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Owner portal",
  robots: { index: false, follow: false },
};

export default async function OwnerPortalPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const data = await loadOwnerPortalByToken(token, getDb());
  if (!data) notFound();

  const price = formatPropertyPrice(data.property.price, data.property.currency);

  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        Owner portal
      </p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">{data.property.title}</h1>
      {data.label ? <p className="text-[13px] text-muted-foreground">{data.label}</p> : null}
      <p className="mt-1 text-[13px] text-muted-foreground">
        {formatAddress({ city: data.property.city })} · {price ?? "Price on request"} ·{" "}
        {data.property.status}
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <StatCard label="Scheduled viewings" value={data.stats.viewingsScheduled} />
        <StatCard label="Completed viewings" value={data.stats.viewingsCompleted} />
        <StatCard label="Marketplace inquiries" value={data.stats.inquiries} />
        <StatCard
          label="Last activity"
          value={
            data.stats.lastActivityAt ? formatDateTime(data.stats.lastActivityAt) : "—"
          }
        />
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-[12px] font-medium text-muted-foreground">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-xl font-semibold tabular-nums">{value}</p>
      </CardContent>
    </Card>
  );
}
