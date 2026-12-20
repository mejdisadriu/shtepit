import Link from "next/link";

import { ListingModerationTable } from "@/components/platform-admin/listing-moderation-table";
import { requirePlatformAdmin } from "@/lib/platform-admin/guards";
import { searchListingsForModeration } from "@/lib/platform-admin/queries/listings";
import { LISTING_MODERATION_STATUSES } from "@/lib/platform-admin/domain";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{
  moderation?: string;
  q?: string;
  city?: string;
  page?: string;
}>;

export default async function AdminListingsPage({ searchParams }: { searchParams: SearchParams }) {
  await requirePlatformAdmin("/admin/listings");
  const sp = await searchParams;
  const moderation = (sp.moderation ?? "pending_review") as (typeof LISTING_MODERATION_STATUSES)[number] | "all";
  const page = Number(sp.page ?? "1") || 1;

  const result = await searchListingsForModeration({
    moderationStatus: moderation,
    q: sp.q,
    city: sp.city,
    page,
  });

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold">Listing moderation</h1>
        <p className="platform-admin-muted mt-1">Approve, reject, suspend, or edit marketplace listings.</p>
      </header>

      <form className="flex flex-wrap gap-2 text-sm" method="get">
        <select
          name="moderation"
          defaultValue={moderation}
          className="rounded border border-white/10 bg-white/5 px-2 py-1"
        >
          <option value="all">All statuses</option>
          {LISTING_MODERATION_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <input
          name="q"
          placeholder="Search title, city, ref"
          defaultValue={sp.q ?? ""}
          className="min-w-[12rem] rounded border border-white/10 bg-white/5 px-2 py-1"
        />
        <input
          name="city"
          placeholder="City"
          defaultValue={sp.city ?? ""}
          className="w-32 rounded border border-white/10 bg-white/5 px-2 py-1"
        />
        <button type="submit" className="rounded bg-white/10 px-3 py-1">
          Filter
        </button>
      </form>

      <ListingModerationTable rows={result.rows} />

      <nav className="flex gap-3 text-sm platform-admin-muted">
        {page > 1 ? (
          <Link
            href={`/admin/listings?moderation=${moderation}&page=${page - 1}&q=${sp.q ?? ""}`}
          >
            ← Previous
          </Link>
        ) : null}
        <span>
          Page {result.page} · {result.total} total
        </span>
        {page * result.pageSize < result.total ? (
          <Link
            href={`/admin/listings?moderation=${moderation}&page=${page + 1}&q=${sp.q ?? ""}`}
          >
            Next →
          </Link>
        ) : null}
      </nav>
    </div>
  );
}