"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { adminAgencyAction } from "@/app/(platform-admin)/admin/actions";

type Row = {
  id: string;
  name: string;
  slug: string;
  agencyStatus: string;
  verifiedAt: Date | null;
  marketplaceEnabled: boolean | null;
  activeListings: number;
};

export function AdminAgenciesTable({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [reason, setReason] = useState("");

  if (!rows.length) return <p className="platform-admin-muted">No agencies found.</p>;

  return (
    <div className="platform-admin-card overflow-x-auto p-0">
      <table className="platform-admin-table">
        <thead>
          <tr>
            <th>Agency</th>
            <th>Status</th>
            <th>Listings</th>
            <th>Marketplace</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <td>
                <div className="font-medium">{row.name}</div>
                <div className="platform-admin-muted text-xs">/{row.slug}</div>
              </td>
              <td>
                <span className="platform-admin-badge">{row.agencyStatus}</span>
                {row.verifiedAt ? (
                  <div className="platform-admin-muted text-xs">verified</div>
                ) : null}
              </td>
              <td>{row.activeListings}</td>
              <td>{row.marketplaceEnabled ? "on" : "off"}</td>
              <td>
                <div className="flex flex-col gap-1">
                  <input
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Suspend reason"
                    className="rounded border border-white/10 bg-white/5 px-1 text-xs"
                  />
                  <div className="flex flex-wrap gap-1">
                    {(["approve", "verify", "suspend"] as const).map((action) => (
                      <button
                        key={action}
                        type="button"
                        disabled={pending}
                        className="rounded bg-white/10 px-2 py-0.5 text-xs capitalize"
                        onClick={() =>
                          start(async () => {
                            const res = await adminAgencyAction(row.id, action, reason);
                            if (res.ok) {
                              toast.success("Saved");
                              router.refresh();
                            } else toast.error(res.message);
                          })
                        }
                      >
                        {action}
                      </button>
                    ))}
                  </div>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}