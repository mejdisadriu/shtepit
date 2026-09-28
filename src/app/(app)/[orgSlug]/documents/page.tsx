import Link from "next/link";

import { PageHeader } from "@/components/ui/misc";
import { requireOrg } from "@/lib/authz/guards";
import { listDocumentTemplates } from "@/lib/agency/document-templates";
import { formatDateTime } from "@/lib/utils";

export default async function DocumentsPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  const context = await requireOrg(orgSlug, "property:read");
  const templates = await listDocumentTemplates(context.organization.id);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6">
      <PageHeader
        title="Documents"
        description="Reusable templates for viewings, offers, and owner communications."
      />

      <ul className="divide-y divide-border rounded-[var(--radius-lg)] border border-border">
        {templates.map((t) => (
          <li key={t.id}>
            <Link
              href={`/${orgSlug}/documents/${t.id}`}
              className="flex items-center justify-between px-4 py-3 hover:bg-muted/40"
            >
              <div>
                <p className="font-medium text-[14px]">{t.title}</p>
                <p className="text-[12px] text-muted-foreground">{t.category}</p>
              </div>
              <span className="text-[12px] text-muted-foreground">
                Updated {formatDateTime(t.updatedAt)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
