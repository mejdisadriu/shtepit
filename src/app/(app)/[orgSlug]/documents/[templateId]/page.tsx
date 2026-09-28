import { notFound } from "next/navigation";

import { DocumentTemplateEditor } from "./document-template-editor";
import { PageHeader } from "@/components/ui/misc";
import { requireOrg } from "@/lib/authz/guards";
import { can } from "@/lib/authz/permissions";
import { getDocumentTemplate } from "@/lib/agency/document-templates";

export default async function DocumentTemplatePage({
  params,
}: {
  params: Promise<{ orgSlug: string; templateId: string }>;
}) {
  const { orgSlug, templateId } = await params;
  const context = await requireOrg(orgSlug, "property:read");
  const template = await getDocumentTemplate(context.organization.id, templateId);
  if (!template) notFound();

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <PageHeader title={template.title} description={`Slug: ${template.slug}`} />
      <DocumentTemplateEditor
        orgSlug={orgSlug}
        template={template}
        canEdit={can(context.role, "organization:update")}
      />
    </div>
  );
}
