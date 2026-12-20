"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { adminResolveReportAction } from "@/app/(platform-admin)/admin/actions";

type Row = {
  id: string;
  category: string;
  details: string | null;
  status: string;
  propertyTitle: string;
  orgName: string;
  createdAt: Date;
};

export function AdminReportsTable({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  if (!rows.length) return <p className="platform-admin-muted">No open reports.</p>;

  return (
    <div className="platform-admin-card overflow-x-auto p-0">
      <table className="platform-admin-table">
        <thead>
          <tr>
            <th>Report</th>
            <th>Listing</th>
            <th>Status</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <td>
                <span className="platform-admin-badge">{row.category}</span>
                <p className="platform-admin-muted mt-1 text-xs">{row.details}</p>
                <p className="platform-admin-muted text-[10px]">
                  {row.createdAt.toLocaleString("de-DE")}
                </p>
              </td>
              <td>
                {row.propertyTitle}
                <div className="platform-admin-muted text-xs">{row.orgName}</div>
              </td>
              <td>{row.status}</td>
              <td className="space-x-1">
                {(["in_review", "resolved", "dismissed"] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    disabled={pending}
                    className="rounded bg-white/10 px-2 py-0.5 text-xs"
                    onClick={() =>
                      start(async () => {
                        const res = await adminResolveReportAction(row.id, status);
                        if (res.ok) {
                          toast.success("Updated");
                          router.refresh();
                        } else toast.error(res.message);
                      })
                    }
                  >
                    {status}
                  </button>
                ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}