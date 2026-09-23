import Link from "next/link";

import { Button } from "@/components/ui/button";
import { queryString } from "@/lib/crm/list-params";
import type { ClientListQuery } from "@/lib/validation/crm";

export function ListPagination({
  orgSlug,
  basePath,
  query,
  totalPages,
  total,
}: {
  orgSlug: string;
  basePath: "leads" | "clients";
  query: ClientListQuery;
  totalPages: number;
  total: number;
}) {
  const prev = query.page > 1 ? query.page - 1 : null;
  const next = query.page < totalPages ? query.page + 1 : null;

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-[13px] text-muted-foreground">
      <p>
        {total} record{total === 1 ? "" : "s"} · page {query.page} of {totalPages}
      </p>
      <div className="flex gap-2">
        <Button asChild variant="secondary" size="sm" disabled={!prev}>
          <Link
            href={
              prev
                ? `/${orgSlug}/${basePath}${queryString({ ...query, page: prev })}`
                : "#"
            }
            aria-disabled={!prev}
          >
            Previous
          </Link>
        </Button>
        <Button asChild variant="secondary" size="sm" disabled={!next}>
          <Link
            href={
              next
                ? `/${orgSlug}/${basePath}${queryString({ ...query, page: next })}`
                : "#"
            }
            aria-disabled={!next}
          >
            Next
          </Link>
        </Button>
      </div>
    </div>
  );
}
