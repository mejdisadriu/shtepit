import "server-only";

import { and, asc, eq } from "drizzle-orm";

import { documentTemplates } from "@/lib/db/schema";
import type { OrgContext } from "@/lib/authz/guards";
import { withOrgContext } from "@/lib/db/tenant";
import { can } from "@/lib/authz/permissions";
import { ForbiddenError } from "@/lib/errors";
import { renderDocumentTemplate } from "@/lib/agency/document-render";

export type DocumentTemplateView = {
  id: string;
  slug: string;
  title: string;
  category: string;
  bodyMarkdown: string;
  updatedAt: Date;
};

const DEFAULT_TEMPLATES: Omit<DocumentTemplateView, "id" | "updatedAt">[] = [
  {
    slug: "viewing-confirmation",
    title: "Viewing confirmation",
    category: "viewings",
    bodyMarkdown:
      "# Viewing confirmation\n\nProperty: **{{propertyTitle}}**\n\nDate: {{viewingDate}}\n\nAgent: {{agentName}}\n\nPlease arrive on time. Contact us if you need to reschedule.",
  },
  {
    slug: "offer-summary",
    title: "Offer summary",
    category: "deals",
    bodyMarkdown:
      "# Offer summary\n\nClient: {{clientName}}\n\nProperty: {{propertyTitle}}\n\nAgreed price: {{agreedPrice}}\n\nCommission: {{commissionSummary}}",
  },
];

export { renderDocumentTemplate } from "@/lib/agency/document-render";

export async function ensureDefaultDocumentTemplates(organizationId: string): Promise<void> {
  await withOrgContext(organizationId, async (tx) => {
    const existing = await tx
      .select({ slug: documentTemplates.slug })
      .from(documentTemplates)
      .where(eq(documentTemplates.organizationId, organizationId));

    const have = new Set(existing.map((e) => e.slug));
    const missing = DEFAULT_TEMPLATES.filter((t) => !have.has(t.slug));
    if (missing.length === 0) return;

    await tx.insert(documentTemplates).values(
      missing.map((t) => ({
        organizationId,
        slug: t.slug,
        title: t.title,
        category: t.category,
        bodyMarkdown: t.bodyMarkdown,
      })),
    );
  });
}

export async function listDocumentTemplates(organizationId: string): Promise<DocumentTemplateView[]> {
  await ensureDefaultDocumentTemplates(organizationId);
  return withOrgContext(organizationId, async (tx) => {
    const rows = await tx
      .select()
      .from(documentTemplates)
      .where(eq(documentTemplates.organizationId, organizationId))
      .orderBy(asc(documentTemplates.category), asc(documentTemplates.title));

    return rows.map((r) => ({
      id: r.id,
      slug: r.slug,
      title: r.title,
      category: r.category,
      bodyMarkdown: r.bodyMarkdown,
      updatedAt: r.updatedAt,
    }));
  });
}

export async function getDocumentTemplate(
  organizationId: string,
  templateId: string,
): Promise<DocumentTemplateView | null> {
  return withOrgContext(organizationId, async (tx) => {
    const [row] = await tx
      .select()
      .from(documentTemplates)
      .where(
        and(
          eq(documentTemplates.organizationId, organizationId),
          eq(documentTemplates.id, templateId),
        ),
      )
      .limit(1);
    if (!row) return null;
    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      category: row.category,
      bodyMarkdown: row.bodyMarkdown,
      updatedAt: row.updatedAt,
    };
  });
}

export async function updateDocumentTemplate(
  context: OrgContext,
  templateId: string,
  data: { title: string; bodyMarkdown: string; category: string },
): Promise<void> {
  if (!can(context.role, "organization:update")) {
    throw new ForbiddenError("Your role cannot edit document templates.");
  }

  await withOrgContext(context.organization.id, async (tx) => {
    await tx
      .update(documentTemplates)
      .set({
        title: data.title.trim(),
        bodyMarkdown: data.bodyMarkdown,
        category: data.category.trim() || "general",
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(documentTemplates.organizationId, context.organization.id),
          eq(documentTemplates.id, templateId),
        ),
      );
  });
}
