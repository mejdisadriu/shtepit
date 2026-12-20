import { AdminReportsTable } from "@/components/platform-admin/admin-reports-table";
import { requirePlatformAdmin } from "@/lib/platform-admin/guards";
import { listListingReports } from "@/lib/platform-admin/queries/reports";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ status?: string; page?: string }>;

export default async function AdminReportsPage({ searchParams }: { searchParams: SearchParams }) {
  await requirePlatformAdmin("/admin/reports");
  const sp = await searchParams;
  const page = Number(sp.page ?? "1") || 1;
  const result = await listListingReports(sp.status ?? "open", page);

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold">Listing reports</h1>
        <p className="platform-admin-muted mt-1">User-submitted reports about marketplace listings.</p>
      </header>
      <form className="flex gap-2 text-sm" method="get">
        <select name="status" defaultValue={sp.status ?? "open"} className="rounded border border-white/10 bg-white/5 px-2 py-1">
          <option value="all">All</option>
          <option value="open">Open</option>
          <option value="in_review">In review</option>
          <option value="resolved">Resolved</option>
          <option value="dismissed">Dismissed</option>
        </select>
        <button type="submit" className="rounded bg-white/10 px-3 py-1">
          Filter
        </button>
      </form>
      <AdminReportsTable rows={result.rows} />
    </div>
  );
}