import Link from "next/link";

import {
  getListingsByCity,
  getMonthlyRevenueSeries,
  getPlatformDashboardMetrics,
  getRecentPlatformActivity,
  listDistinctPropertyCities,
} from "@/lib/platform-admin/queries/dashboard";
import { requirePlatformAdmin } from "@/lib/platform-admin/guards";
import { AdminDashboardFilters } from "@/components/platform-admin/admin-dashboard-filters";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{
  city?: string;
  from?: string;
  to?: string;
}>;

export default async function PlatformAdminDashboardPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await requirePlatformAdmin("/admin");
  const sp = await searchParams;
  const filters = {
    city: sp.city,
    from: sp.from ? new Date(sp.from) : undefined,
    to: sp.to ? new Date(sp.to) : undefined,
  };

  const [metrics, revenueSeries, byCity, activity, cities] = await Promise.all([
    getPlatformDashboardMetrics(filters),
    getMonthlyRevenueSeries(6),
    getListingsByCity(),
    getRecentPlatformActivity(),
    listDistinctPropertyCities(),
  ]);

  const maxRevenue = Math.max(...revenueSeries.map((r) => r.cents), 1);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Administration</h1>
          <p className="platform-admin-muted mt-1">
            Live metrics from the production database — filters apply to listing counts.
          </p>
        </div>
        <AdminDashboardFilters cities={cities} />
      </header>

      <section className="platform-admin-stat-grid">
        {[
          ["Users", metrics.totalUsers, `${metrics.activeUsers} active`],
          ["Properties", metrics.totalProperties, `${metrics.activeListings} live`],
          ["Pending review", metrics.pendingListings, "moderation queue"],
          ["Rejected", metrics.rejectedListings, "needs seller action"],
          ["Drafts", metrics.draftListings, "not submitted"],
          ["Suspended listings", metrics.suspendedListings, "hidden"],
          ["Agencies", metrics.registeredAgencies, `${metrics.agenciesPending} pending`],
          ["Premium active", metrics.premiumListings, "paid promotions"],
          ["Inquiries", metrics.totalInquiries, "marketplace leads"],
          [
            "Revenue",
            `€${metrics.revenueEur.toLocaleString("de-DE", { minimumFractionDigits: 2 })}`,
            "verified payments",
          ],
        ].map(([label, value, sub]) => (
          <div key={String(label)} className="platform-admin-card">
            <div className="platform-admin-muted">{label}</div>
            <div className="platform-admin-stat">{value}</div>
            <div className="platform-admin-muted">{sub}</div>
          </div>
        ))}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="platform-admin-card">
          <h2 className="font-medium">Revenue (6 months)</h2>
          <div className="platform-admin-bar-chart" aria-hidden>
            {revenueSeries.map((row) => (
              <div key={row.month} className="flex flex-1 flex-col items-center gap-1">
                <div
                  className="platform-admin-bar w-full"
                  style={{ height: `${Math.max(8, (row.cents / maxRevenue) * 100)}%` }}
                />
                <span className="platform-admin-muted text-[10px]">{row.month.slice(5)}</span>
              </div>
            ))}
          </div>
          {revenueSeries.length === 0 ? (
            <p className="platform-admin-muted mt-2">No paid promotion orders yet.</p>
          ) : null}
        </div>

        <div className="platform-admin-card">
          <h2 className="font-medium">Active listings by city</h2>
          <ul className="mt-3 space-y-1 text-sm">
            {byCity.map((row) => (
              <li key={row.city} className="flex justify-between gap-2">
                <span>{row.city}</span>
                <span className="platform-admin-muted tabular-nums">{row.count}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="platform-admin-card">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-medium">Recent activity</h2>
          <Link href="/admin/listings?moderation=pending_review" className="text-sm underline">
            Open moderation
          </Link>
        </div>
        <ul className="space-y-2 text-sm">
          {activity.map((row, i) => (
            <li key={`${row.kind}-${i}`} className="flex justify-between gap-3">
              <span>
                <span className="platform-admin-badge mr-2">{row.kind}</span>
                {row.label}
              </span>
              <time className="platform-admin-muted shrink-0" dateTime={row.at.toISOString()}>
                {row.at.toLocaleString("de-DE")}
              </time>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}