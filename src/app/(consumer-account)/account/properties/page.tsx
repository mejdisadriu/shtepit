import Link from "next/link";

import { AccountPropertyList } from "@/components/account/account-property-list";
import { requirePrivateSeller } from "@/lib/private-seller/guards";
import { listPrivateSellerProperties } from "@/lib/private-seller/queries";
import { propertyListQuerySchema } from "@/lib/validation/properties";

type SearchParams = Record<string, string | string[] | undefined>;

export default async function AccountPropertiesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const ctx = await requirePrivateSeller();
  const raw = await searchParams;
  const query = propertyListQuerySchema.parse({
    page: raw.page,
    pageSize: raw.pageSize,
    q: raw.q,
    sort: raw.sort,
    dir: raw.dir,
  });

  const result = await listPrivateSellerProperties(ctx, query, ctx.user.emailVerified);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <header className="agency-page-header flex-1 space-y-1 sm:py-4">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">Pronat e mia</h1>
          <p className="text-[13px] text-muted-foreground">
            {result.total} listim{result.total === 1 ? "" : "e"}
          </p>
        </header>
        <Link href="/account/properties/new" className="account-page-cta">
          Shto pronë
        </Link>
      </div>

      <AccountPropertyList items={result.items} />

      {result.totalPages > 1 ? (
        <nav className="flex justify-center gap-2 text-[13px]" aria-label="Pagination">
          {query.page > 1 ? (
            <Link
              href={`/account/properties?page=${query.page - 1}`}
              className="font-medium text-brand hover:underline"
            >
              Previous
            </Link>
          ) : null}
          <span className="text-muted-foreground">
            Page {result.page} of {result.totalPages}
          </span>
          {query.page < result.totalPages ? (
            <Link
              href={`/account/properties?page=${query.page + 1}`}
              className="font-medium text-brand hover:underline"
            >
              Next
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
