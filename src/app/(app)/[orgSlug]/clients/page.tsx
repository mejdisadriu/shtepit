import Link from "next/link";

import { ClientsTable } from "@/components/crm/clients-table";
import { ListPagination } from "@/components/crm/list-pagination";
import { ListToolbar } from "@/components/crm/list-toolbar";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/misc";
import {
  canAssignClients,
  canCreateClient,
  canDeleteClient,
} from "@/lib/crm/authorization";
import { parseClientListQuery } from "@/lib/crm/list-params";
import { listClients } from "@/lib/crm/queries/clients";
import { requireOrg } from "@/lib/authz/guards";
import { listMembers } from "@/lib/organizations/queries";

export default async function ClientsPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { orgSlug } = await params;
  const context = await requireOrg(orgSlug, "client:read");
  const query = parseClientListQuery(await searchParams);

  const [page, members] = await Promise.all([
    listClients(context.organization.id, query, context.user.id),
    listMembers(context.organization.id),
  ]);

  const canCreate = canCreateClient(context.role);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8 sm:px-6">
      <PageHeader
        title="Clients"
        description="People you are actively working with — from first qualification through to won or lost."
        actions={
          canCreate ? (
            <Button asChild variant="primary" size="sm">
              <Link href={`/${orgSlug}/clients/new?stage=active`}>New client</Link>
            </Button>
          ) : null
        }
      />

      <ListToolbar
        orgSlug={orgSlug}
        basePath="clients"
        query={query}
        newHref={canCreate ? `/${orgSlug}/clients/new?stage=active` : undefined}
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
        basePath="clients"
        query={query}
        total={page.total}
        totalPages={page.totalPages}
      />
    </div>
  );
}
