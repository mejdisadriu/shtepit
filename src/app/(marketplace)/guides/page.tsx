import type { Metadata } from "next";
import Link from "next/link";

import { listPublishedArticles } from "@/lib/marketplace/articles";

export const metadata: Metadata = {
  title: "Guides & knowledge",
};

export const dynamic = "force-dynamic";

export default async function GuidesPage() {
  const articles = await listPublishedArticles();

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-semibold text-foreground">Guides</h1>
      <p className="text-[14px] text-muted-foreground">
        Buying, renting, and investing in Kosovo real estate. Articles are published by the Shtëpit team.
      </p>
      {articles.length === 0 ? (
        <p className="text-[14px] text-muted-foreground">No published guides yet — check back soon.</p>
      ) : (
        <ul className="space-y-4">
          {articles.map((a) => (
            <li key={a.slug}>
              <Link href={`/guides/${a.slug}`} className="group block rounded-xl border border-border p-4 hover:border-brand">
                <h2 className="font-display text-lg font-semibold group-hover:text-brand">{a.title}</h2>
                {a.summary ? <p className="mt-1 text-[13px] text-muted-foreground">{a.summary}</p> : null}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}