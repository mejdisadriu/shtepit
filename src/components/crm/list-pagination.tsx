import Link from "next/link";

import { Button } from "@/components/ui/button";
import { queryString } from "@/lib/crm/list-params";
import type { ClientListQuery } from "@/lib/validation/crm";

export function ListPagination<T extends { page: number }>({
  orgSlug,
  basePath,
  query,
  totalPages,
  total,
  buildQueryString,
}: {
  orgSlug: string;
  basePath: "leads" | "clients" | "deals";
  query: T;
  totalPages: number;
  total: number;
  buildQueryString?: (query: T) => string;
}) {
  const qs =
    buildQueryString ??
    ((q: T) => queryString(q as unknown as ClientListQuery));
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
                ? `/${orgSlug}/${basePath}${qs({ ...query, page: prev } as T)}`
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
                ? `/${orgSlug}/${basePath}${qs({ ...query, page: next } as T)}`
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
