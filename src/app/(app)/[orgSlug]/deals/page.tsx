import Link from "next/link";

import { DealsListToolbar } from "@/components/deals/deals-list-toolbar";
import { DealsTable } from "@/components/deals/deals-table";
import { ListPagination } from "@/components/crm/list-pagination";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/misc";
import { canCreateDeal } from "@/lib/deals/authorization";
import { dealQueryString, parseDealListQuery } from "@/lib/deals/list-params";
import { listDeals } from "@/lib/deals/queries/deals";
import { requireOrg } from "@/lib/authz/guards";
import { listMembers } from "@/lib/organizations/queries";

export default async function DealsPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { orgSlug } = await params;
  const context = await requireOrg(orgSlug, "deal:read");
  const query = parseDealListQuery(await searchParams);

  const [page, members] = await Promise.all([
    listDeals(context.organization.id, query),
    listMembers(context.organization.id),
  ]);

  const canCreate = canCreateDeal(context.role);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8 sm:px-6">
      <PageHeader
        title="Deals"
        description="Closed transactions tied to clients and listings — from first draft through completion."
        actions={
          canCreate ? (
            <Button asChild variant="primary" size="sm">
              <Link href={`/${orgSlug}/deals/new`}>New deal</Link>
            </Button>
          ) : null
        }
      />

      <DealsListToolbar
        orgSlug={orgSlug}
        query={query}
        members={members.map((m) => ({ userId: m.userId, name: m.name }))}
        canCreate={canCreate}
      />

      <DealsTable orgSlug={orgSlug} items={page.items} />

      <ListPagination
        orgSlug={orgSlug}
        basePath="deals"
        query={query}
        total={page.total}
        totalPages={page.totalPages}
        buildQueryString={dealQueryString}
      />
    </div>
  );
}
