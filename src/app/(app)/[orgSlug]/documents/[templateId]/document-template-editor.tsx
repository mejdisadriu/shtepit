"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { saveDocumentTemplateAction } from "@/app/(app)/[orgSlug]/agency/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { renderDocumentTemplate } from "@/lib/agency/document-render";

export function DocumentTemplateEditor({
  orgSlug,
  template,
  canEdit,
}: {
  orgSlug: string;
  template: {
    id: string;
    title: string;
    category: string;
    bodyMarkdown: string;
  };
  canEdit: boolean;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(template.title);
  const [category, setCategory] = useState(template.category);
  const [body, setBody] = useState(template.bodyMarkdown);
  const [busy, setBusy] = useState(false);

  const preview = renderDocumentTemplate(body, {
    propertyTitle: "Sample listing",
    clientName: "Sample client",
    viewingDate: "2026-04-01 10:00",
    agentName: "Agent name",
    agreedPrice: "€120,000",
    commissionSummary: "3% · €3,600",
  });

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-[15px]">Template</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Field label="Title">
            {({ id }) => (
              <Input id={id} value={title} onChange={(e) => setTitle(e.target.value)} disabled={!canEdit} />
            )}
          </Field>
          <Field label="Category">
            {({ id }) => (
              <Input
                id={id}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                disabled={!canEdit}
              />
            )}
          </Field>
          <Field label='Body (Markdown, {{variables}} supported)'>
            {({ id }) => (
              <Textarea
                id={id}
                rows={14}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                disabled={!canEdit}
              />
            )}
          </Field>
          {canEdit ? (
            <Button
              size="sm"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                const fd = new FormData();
                fd.set("orgSlug", orgSlug);
                fd.set("templateId", template.id);
                fd.set("title", title);
                fd.set("category", category);
                fd.set("bodyMarkdown", body);
                const result = await saveDocumentTemplateAction(fd);
                setBusy(false);
                if (result.status === "success") {
                  toast.success(result.message);
                  router.refresh();
                } else toast.error(result.message);
              }}
            >
              Save template
            </Button>
          ) : null}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="text-[15px]">Preview</CardTitle>
        </CardHeader>
        <CardContent>
          <pre className="whitespace-pre-wrap text-[13px] leading-relaxed">{preview}</pre>
        </CardContent>
      </Card>
    </div>
  );
}
