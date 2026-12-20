import type { Metadata } from "next";
import Link from "next/link";

import { listPublicDevelopments } from "@/lib/marketplace/developments";

export const metadata: Metadata = {
  title: "New developments",
};

export const dynamic = "force-dynamic";

export default async function DevelopmentsPage() {
  const rows = await listPublicDevelopments();

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-semibold text-foreground">New developments</h1>
      <p className="text-[14px] text-muted-foreground">
        Residential and mixed-use projects published by participating developers and agencies.
      </p>
      {rows.length === 0 ? (
        <p className="text-[14px] text-muted-foreground">
          No development projects are published on the marketplace yet.
        </p>
      ) : (
        <ul className="space-y-4">
          {rows.map((d) => (
            <li key={d.id} className="rounded-xl border border-border p-5">
              <h2 className="font-display text-xl font-semibold">{d.name}</h2>
              <p className="text-[13px] text-muted-foreground">
                {d.city}
                {d.neighborhood ? ` · ${d.neighborhood}` : ""}
                {d.developerName ? ` · ${d.developerName}` : ""}
              </p>
              {d.description ? (
                <p className="mt-2 text-[14px] text-muted-foreground line-clamp-3">{d.description}</p>
              ) : null}
              <Link href={`/?city=${encodeURIComponent(d.city)}`} className="mt-3 inline-block text-[13px] font-semibold text-brand hover:underline">
                View listings in {d.city}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}