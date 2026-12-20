import { requirePlatformAdmin } from "@/lib/platform-admin/guards";
import { listPromotionOrders, paymentStatusSummary } from "@/lib/platform-admin/queries/payments";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ status?: string }>;

export default async function AdminPaymentsPage({ searchParams }: { searchParams: SearchParams }) {
  await requirePlatformAdmin("/admin/payments");
  const sp = await searchParams;
  const status = sp.status ?? "all";
  const [summary, orders] = await Promise.all([
    paymentStatusSummary(),
    listPromotionOrders(status, 1, 50),
  ]);

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold">Payments</h1>
        <p className="platform-admin-muted mt-1">
          Promotion orders — activations happen only after Stripe webhook confirmation.
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        {summary.map((row) => (
          <div key={row.status} className="platform-admin-card text-sm">
            <div className="platform-admin-badge">{row.status}</div>
            <div className="platform-admin-stat text-lg">{row.n}</div>
            <div className="platform-admin-muted">€{(row.cents / 100).toFixed(2)}</div>
          </div>
        ))}
      </div>

      <form method="get" className="text-sm">
        <select name="status" defaultValue={status} className="rounded border border-white/10 bg-white/5 px-2 py-1">
          <option value="all">All statuses</option>
          <option value="pending_payment">Pending</option>
          <option value="paid">Paid</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>
        <button type="submit" className="ml-2 rounded bg-white/10 px-3 py-1">
          Filter
        </button>
      </form>

      <div className="platform-admin-card overflow-x-auto p-0">
        <table className="platform-admin-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Package</th>
              <th>Listing</th>
              <th>Buyer</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Reference</th>
            </tr>
          </thead>
          <tbody>
            {orders.rows.map((row) => (
              <tr key={row.id}>
                <td className="platform-admin-muted text-xs">
                  {row.createdAt.toLocaleString("de-DE")}
                </td>
                <td>{row.packageName}</td>
                <td className="text-xs">{row.propertyTitle}</td>
                <td className="text-xs">
                  {row.purchaserName}
                  <br />
                  {row.purchaserEmail}
                </td>
                <td>
                  €{(row.amountCents / 100).toFixed(2)} {row.currency}
                </td>
                <td>
                  <span className="platform-admin-badge">{row.status}</span>
                </td>
                <td className="platform-admin-muted text-xs">{row.providerReference ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}