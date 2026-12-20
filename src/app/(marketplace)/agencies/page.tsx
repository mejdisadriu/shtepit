import type { Metadata } from "next";

import { listPublicAgencies } from "@/lib/marketplace/agency-directory";

export const metadata: Metadata = {
  title: "Real estate agencies",
};

export const dynamic = "force-dynamic";

export default async function AgenciesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const agencies = await listPublicAgencies({ q, limit: 48 });

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-semibold text-foreground">Agencies</h1>
      <p className="text-[14px] text-muted-foreground">
        Participating agencies with marketplace listings enabled on Shtëpit.
      </p>
      {agencies.length === 0 ? (
        <p className="text-[14px] text-muted-foreground">No agencies match your search.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {agencies.map((a) => (
            <li
              key={a.organizationId}
              className="flex gap-4 rounded-xl border border-border bg-surface-raised p-4"
            >
              {a.showLogo && a.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={a.logo} alt="" className="size-14 rounded-md border object-cover" />
              ) : (
                <span className="flex size-14 items-center justify-center rounded-md bg-brand-subtle font-display text-lg font-semibold text-brand">
                  {a.name.slice(0, 1)}
                </span>
              )}
              <div>
                <p className="font-display text-lg font-semibold">{a.showName ? a.name : "Agency"}</p>
                <p className="text-[13px] text-muted-foreground">
                  {a.activeListings} active listing{a.activeListings === 1 ? "" : "s"}
                </p>
                {a.publicContactPhone ? (
                  <p className="mt-1 text-[13px]">
                    <a href={`tel:${a.publicContactPhone}`} className="text-brand hover:underline">
                      {a.publicContactPhone}
                    </a>
                  </p>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}