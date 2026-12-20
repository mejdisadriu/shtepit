import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { getPublishedArticleBySlug } from "@/lib/marketplace/articles";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await getPublishedArticleBySlug(slug);
  if (!article) return { title: "Guide" };
  return { title: article.title, description: article.summary ?? undefined };
}

export default async function GuideArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await getPublishedArticleBySlug(slug);
  if (!article) notFound();

  return (
    <article className="prose prose-neutral dark:prose-invert mx-auto max-w-3xl">
      <Link href="/guides" className="text-[13px] font-medium text-brand hover:underline">
        ← Guides
      </Link>
      <h1 className="font-display text-3xl font-semibold">{article.title}</h1>
      <ArticleBody bodyMd={article.bodyMd} />
    </article>
  );
}

function ArticleBody({ bodyMd }: { bodyMd: string }) {
  return (
    <div className="mt-6 whitespace-pre-wrap text-[15px] leading-relaxed text-foreground">
      {bodyMd}
    </div>
  );
}