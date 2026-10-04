import Link from "next/link";

import { seedDemoFormAction } from "@/app/(app)/[orgSlug]/crm/actions";
import { ClientsTable } from "@/components/crm/clients-table";
import { ListPagination } from "@/components/crm/list-pagination";
import { ListToolbar } from "@/components/crm/list-toolbar";
import { PipelineBoard } from "@/components/crm/pipeline-board";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/misc";
import {
  canAssignClients,
  canCreateClient,
  canDeleteClient,
  canUpdateAnyClient,
} from "@/lib/crm/authorization";
import { isDemoModeEnabled } from "@/lib/crm/demo-seed";
import { parseClientListQuery } from "@/lib/crm/list-params";
import { leadStageCounts, listLeads } from "@/lib/crm/queries/clients";
import { listRecentActivitiesForLeadPipeline } from "@/lib/crm/queries/timeline";
import { requireOrg } from "@/lib/authz/guards";
import { listMembers } from "@/lib/organizations/queries";

export default async function LeadsPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { orgSlug } = await params;
  const context = await requireOrg(orgSlug, "client:read");
  const query = parseClientListQuery(await searchParams);

  const [page, pipeline, counts, members, activitiesByStage] = await Promise.all([
    listLeads(context.organization.id, query, context.user.id),
    listLeads(
      context.organization.id,
      { ...query, page: 1, pageSize: 60 },
      context.user.id,
    ),
    leadStageCounts(context.organization.id),
    listMembers(context.organization.id),
    listRecentActivitiesForLeadPipeline(context.organization.id),
  ]);

  const canCreate = canCreateClient(context.role);
  const canEdit =
    canUpdateAnyClient(context.role) ||
    page.items.some((c) => c.assignedAgentId === context.user.id);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8 sm:px-6">
      <PageHeader
        title="Leads"
        description="Inbound enquiries moving through qualification. Advancing a lead to Active moves them into Clients."
        actions={
          <>
            {isDemoModeEnabled() ? (
              <form action={seedDemoFormAction}>
                <input type="hidden" name="orgSlug" value={orgSlug} />
                <Button type="submit" variant="secondary" size="sm">
                  Load demo data
                </Button>
              </form>
            ) : null}
            {canCreate ? (
              <Button asChild variant="primary" size="sm">
                <Link href={`/${orgSlug}/clients/new?stage=new`}>New lead</Link>
              </Button>
            ) : null}
          </>
        }
      />

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-foreground">Pipeline</h2>
        <PipelineBoard
          orgSlug={orgSlug}
          items={pipeline.items}
          counts={counts}
          activitiesByStage={activitiesByStage}
          canEdit={canEdit}
        />
      </section>

      <section className="space-y-4">
        <ListToolbar
          orgSlug={orgSlug}
          basePath="leads"
          query={query}
          newHref={canCreate ? `/${orgSlug}/clients/new?stage=new` : undefined}
          canCreate={canCreate}
        />
        <ClientsTable
          orgSlug={orgSlug}
          items={page.items}
          canAssign={canAssignClients(context.role)}
          canDelete={canDeleteClient(context.role)}
          members={members.map((m) => ({ userId: m.userId, name: m.name }))}
        />
        <ListPagination
          orgSlug={orgSlug}
          basePath="leads"
          query={query}
          total={page.total}
          totalPages={page.totalPages}
        />
      </section>
    </div>
  );
}
