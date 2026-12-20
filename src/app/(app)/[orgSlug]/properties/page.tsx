import Link from "next/link";

import { PropertyListToolbar } from "@/components/properties/property-list-toolbar";
import { PropertyListingGrid } from "@/components/properties/property-listing-grid";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/misc";
import { canCreateProperty, canUpdateProperty } from "@/lib/properties/authorization";
import { parsePropertyListQuery, propertyQueryString } from "@/lib/properties/list-params";
import { listProperties } from "@/lib/properties/queries/properties";
import { requireOrg } from "@/lib/authz/guards";
import type { PropertyListQuery } from "@/lib/validation/properties";

function PropertyPagination({
  orgSlug,
  query,
  total,
  totalPages,
}: {
  orgSlug: string;
  query: PropertyListQuery;
  total: number;
  totalPages: number;
}) {
  const prev = query.page > 1 ? query.page - 1 : null;
  const next = query.page < totalPages ? query.page + 1 : null;
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-[13px] text-muted-foreground">
      <p>
        {total} listing{total === 1 ? "" : "s"} · page {query.page} of {totalPages}
      </p>
      <div className="flex gap-2">
        <Button asChild variant="secondary" size="sm" disabled={!prev}>
          <Link
            href={
              prev ? `/${orgSlug}/properties${propertyQueryString({ ...query, page: prev })}` : "#"
            }
          >
            Previous
          </Link>
        </Button>
        <Button asChild variant="secondary" size="sm" disabled={!next}>
          <Link
            href={
              next ? `/${orgSlug}/properties${propertyQueryString({ ...query, page: next })}` : "#"
            }
          >
            Next
          </Link>
        </Button>
      </div>
    </div>
  );
}

export default async function PropertiesPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { orgSlug } = await params;
  const context = await requireOrg(orgSlug, "property:read");
  const query = parsePropertyListQuery(await searchParams);
  const page = await listProperties(context.organization.id, query);
  const canCreate = canCreateProperty(context.role);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8 sm:px-6">
      <PageHeader
        title="Properties"
        description="Listings your agency represents — with media, documents, and a full change history."
      />
      <PropertyListToolbar orgSlug={orgSlug} query={query} canCreate={canCreate} />
      <PropertyListingGrid
        orgSlug={orgSlug}
        items={page.items.map((item) => ({
          ...item,
          canManage: canUpdateProperty(context.role, context.user.id, {
            listingAgentId: item.listingAgentId,
            createdById: item.createdById,
          }),
        }))}
      />
      <PropertyPagination
        orgSlug={orgSlug}
        query={query}
        total={page.total}
        totalPages={page.totalPages}
      />
    </div>
  );
}
