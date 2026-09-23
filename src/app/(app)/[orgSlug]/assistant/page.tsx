import type { Metadata } from "next";

import { AssistantPanel } from "./assistant-panel";
import { PageHeader } from "@/components/ui/misc";
import { requireOrg } from "@/lib/authz/guards";
import { can } from "@/lib/authz/permissions";
import { isAiConfigured } from "@/lib/config/integrations";

export const metadata: Metadata = {
  title: "AI assistant",
};

export default async function AssistantPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  const context = await requireOrg(orgSlug, "organization:read");

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <PageHeader
        title="AI command center"
        description="Ask questions about clients and listings in your workspace. The assistant uses tools and only sees data you are allowed to access."
      />

      <AssistantPanel
        orgSlug={orgSlug}
        aiConfigured={isAiConfigured()}
        canUseAi={can(context.role, "ai:use")}
      />
    </div>
  );
}
