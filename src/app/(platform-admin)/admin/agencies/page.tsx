import { AdminAgenciesTable } from "@/components/platform-admin/admin-agencies-table";
import { requirePlatformAdmin } from "@/lib/platform-admin/guards";
import { searchAgencies } from "@/lib/platform-admin/queries/agencies";
import { AGENCY_STATUSES } from "@/lib/platform-admin/domain";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ status?: string; q?: string; page?: string }>;

export default async function AdminAgenciesPage({ searchParams }: { searchParams: SearchParams }) {
  await requirePlatformAdmin("/admin/agencies");
  const sp = await searchParams;
  const page = Number(sp.page ?? "1") || 1;
  const status = (sp.status ?? "all") as (typeof AGENCY_STATUSES)[number] | "all";

  const result = await searchAgencies({ status, q: sp.q, page });

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold">Agencies</h1>
        <p className="platform-admin-muted mt-1">Approve, verify, suspend, and monitor agencies.</p>
      </header>

      <form className="flex gap-2 text-sm" method="get">
        <select name="status" defaultValue={status} className="rounded border border-white/10 bg-white/5 px-2 py-1">
          <option value="all">All</option>
          {AGENCY_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <input
          name="q"
          placeholder="Agency name"
          defaultValue={sp.q ?? ""}
          className="min-w-[12rem] rounded border border-white/10 bg-white/5 px-2 py-1"
        />
        <button type="submit" className="rounded bg-white/10 px-3 py-1">
          Filter
        </button>
      </form>

      <AdminAgenciesTable rows={result.rows} />
    </div>
  );
}