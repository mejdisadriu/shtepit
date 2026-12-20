import Link from "next/link";

import { AdminUsersTable } from "@/components/platform-admin/admin-users-table";
import { requirePlatformAdmin } from "@/lib/platform-admin/guards";
import { searchPlatformUsers } from "@/lib/platform-admin/queries/users";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ q?: string; suspended?: string; page?: string }>;

export default async function AdminUsersPage({ searchParams }: { searchParams: SearchParams }) {
  await requirePlatformAdmin("/admin/users");
  const sp = await searchParams;
  const page = Number(sp.page ?? "1") || 1;
  const suspended = (sp.suspended as "all" | "yes" | "no") ?? "all";

  const result = await searchPlatformUsers({
    q: sp.q,
    suspended,
    page,
  });

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold">Users</h1>
        <p className="platform-admin-muted mt-1">Search accounts, view activity, suspend or reactivate.</p>
      </header>

      <form className="flex gap-2 text-sm" method="get">
        <input
          name="q"
          placeholder="Name or email"
          defaultValue={sp.q ?? ""}
          className="min-w-[14rem] rounded border border-white/10 bg-white/5 px-2 py-1"
        />
        <select name="suspended" defaultValue={suspended} className="rounded border border-white/10 bg-white/5 px-2 py-1">
          <option value="all">All</option>
          <option value="no">Active</option>
          <option value="yes">Suspended</option>
        </select>
        <button type="submit" className="rounded bg-white/10 px-3 py-1">
          Search
        </button>
      </form>

      <AdminUsersTable rows={result.rows} />

      <nav className="platform-admin-muted text-sm">
        Page {result.page} · {result.total} users{" "}
        {page > 1 ? <Link href={`/admin/users?page=${page - 1}`}>← Prev</Link> : null}{" "}
        {page * result.pageSize < result.total ? (
          <Link href={`/admin/users?page=${page + 1}`}>Next →</Link>
        ) : null}
      </nav>
    </div>
  );
}