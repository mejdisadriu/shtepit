import "server-only";

import { and, desc, eq } from "drizzle-orm";

import { marketplaceArticles } from "@/lib/db/schema";
import { getDb } from "@/lib/db/client";

export type ArticleSummary = {
  slug: string;
  title: string;
  summary: string | null;
  category: string;
  locale: string;
  publishedAt: Date | null;
};

export async function listPublishedArticles(locale?: string): Promise<ArticleSummary[]> {
  const db = getDb();
  const rows = await db
    .select({
      slug: marketplaceArticles.slug,
      title: marketplaceArticles.title,
      summary: marketplaceArticles.summary,
      category: marketplaceArticles.category,
      locale: marketplaceArticles.locale,
      publishedAt: marketplaceArticles.publishedAt,
    })
    .from(marketplaceArticles)
    .where(
      and(
        eq(marketplaceArticles.published, true),
        locale ? eq(marketplaceArticles.locale, locale) : undefined,
      ),
    )
    .orderBy(desc(marketplaceArticles.publishedAt))
    .limit(40);

  return rows;
}

export async function getPublishedArticleBySlug(slug: string) {
  const db = getDb();
  const [row] = await db
    .select()
    .from(marketplaceArticles)
    .where(and(eq(marketplaceArticles.slug, slug), eq(marketplaceArticles.published, true)))
    .limit(1);
  return row ?? null;
}