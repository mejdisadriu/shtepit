import { redirect } from "next/navigation";

import { LeadRoutingForm } from "./lead-routing-form";
import { PageHeader } from "@/components/ui/misc";
import { requireOrg } from "@/lib/authz/guards";
import { can } from "@/lib/authz/permissions";
import { getLeadRoutingRule } from "@/lib/agency/lead-routing";
import { listMembers } from "@/lib/organizations/queries";
import { withOrgContext } from "@/lib/db/tenant";

export default async function LeadRoutingSettingsPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  const context = await requireOrg(orgSlug, "organization:read");
  if (!can(context.role, "organization:update")) {
    redirect(`/${orgSlug}/settings`);
  }

  const [rule, members] = await Promise.all([
    withOrgContext(context.organization.id, (tx) => getLeadRoutingRule(tx, context.organization.id)),
    listMembers(context.organization.id),
  ]);

  return (
    <div className="mx-auto w-full max-w-lg space-y-6 px-4 py-8 sm:px-6">
      <PageHeader
        title="Lead routing"
        description="Control how marketplace inquiries are assigned when they arrive."
      />
      <LeadRoutingForm
        orgSlug={orgSlug}
        initial={{
          enabled: rule?.enabled ?? true,
          strategy: (rule?.strategy as "listing_agent") ?? "listing_agent",
          fallbackAgentId: rule?.fallbackAgentId ?? null,
        }}
        members={members.map((m) => ({ userId: m.userId, name: m.name }))}
      />
    </div>
  );
}
