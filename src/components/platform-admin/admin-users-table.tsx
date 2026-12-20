"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import {
  adminReactivateUserAction,
  adminSuspendUserAction,
} from "@/app/(platform-admin)/admin/actions";

type Row = {
  id: string;
  name: string | null;
  email: string;
  emailVerified: boolean;
  accountKind: string | null;
  suspendedAt: Date | null;
  createdAt: Date;
};

export function AdminUsersTable({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [reason, setReason] = useState("");

  if (!rows.length) return <p className="platform-admin-muted">No users found.</p>;

  return (
    <div className="platform-admin-card overflow-x-auto p-0">
      <table className="platform-admin-table">
        <thead>
          <tr>
            <th>User</th>
            <th>Kind</th>
            <th>Joined</th>
            <th>Status</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <td>
                <Link href={`/admin/users/${row.id}`} className="font-medium underline">
                  {row.name ?? "—"}
                </Link>
                <p className="platform-admin-muted text-xs">{row.email}</p>
              </td>
              <td className="text-xs">{row.accountKind ?? "—"}</td>
              <td className="platform-admin-muted text-xs">
                {row.createdAt.toLocaleDateString("de-DE")}
              </td>
              <td>
                {row.suspendedAt ? (
                  <span className="platform-admin-badge">suspended</span>
                ) : (
                  <span className="platform-admin-muted">active</span>
                )}
              </td>
              <td className="text-right">
                {row.suspendedAt ? (
                  <button
                    type="button"
                    disabled={pending}
                    className="rounded bg-white/10 px-2 py-0.5 text-xs"
                    onClick={() =>
                      start(async () => {
                        const res = await adminReactivateUserAction(row.id);
                        if (res.ok) {
                          toast.success("Reactivated");
                          router.refresh();
                        } else toast.error(res.message);
                      })
                    }
                  >
                    Reactivate
                  </button>
                ) : (
                  <div className="flex flex-col items-end gap-1">
                    <input
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Reason"
                      className="w-28 rounded border border-white/10 bg-white/5 px-1 text-xs"
                    />
                    <button
                      type="button"
                      disabled={pending}
                      className="rounded bg-red-800/80 px-2 py-0.5 text-xs"
                      onClick={() =>
                        start(async () => {
                          const res = await adminSuspendUserAction(row.id, reason);
                          if (res.ok) {
                            toast.success("Suspended");
                            router.refresh();
                          } else toast.error(res.message);
                        })
                      }
                    >
                      Suspend
                    </button>
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}