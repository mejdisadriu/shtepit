"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import {
  adminApproveListingAction,
  adminDeleteListingAction,
  adminRejectListingAction,
  adminRestoreListingAction,
  adminSuspendListingAction,
} from "@/app/(platform-admin)/admin/actions";

type Row = {
  id: string;
  title: string;
  city: string | null;
  price: string | null;
  currency: string;
  moderationStatus: string;
  orgName: string;
  orgSlug: string;
  rejectedReason: string | null;
  updatedAt: Date;
};

export function ListingModerationTable({ rows }: { rows: Row[] }) {
  if (rows.length === 0) {
    return <p className="platform-admin-muted">No listings match these filters.</p>;
  }

  return (
    <div className="platform-admin-card overflow-x-auto p-0">
      <table className="platform-admin-table">
        <thead>
          <tr>
            <th>Listing</th>
            <th>Org</th>
            <th>Status</th>
            <th>Updated</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <ListingRow key={row.id} row={row} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ListingRow({ row }: { rows?: never; row: Row }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [reason, setReason] = useState("");

  async function run(action: () => Promise<{ ok: boolean; message?: string }>) {
    start(async () => {
      const res = await action();
      if (res.ok) {
        toast.success("Updated");
        router.refresh();
      } else toast.error(res.message ?? "Failed");
    });
  }

  return (
    <tr>
      <td>
        <div className="font-medium">{row.title}</div>
        <div className="platform-admin-muted text-xs">
          {row.city} · {row.price} {row.currency}
        </div>
        <Link href={`/listing/${row.id}`} className="text-xs underline" target="_blank">
          Preview
        </Link>
      </td>
      <td>{row.orgName}</td>
      <td>
        <span className="platform-admin-badge">{row.moderationStatus}</span>
        {row.rejectedReason ? (
          <div className="platform-admin-muted mt-1 text-xs">{row.rejectedReason}</div>
        ) : null}
      </td>
      <td className="platform-admin-muted text-xs">
        {row.updatedAt.toLocaleString("de-DE")}
      </td>
      <td className="min-w-[14rem]">
        <div className="flex flex-col gap-1">
          <input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason (reject / suspend)"
            className="w-full rounded border border-white/10 bg-white/5 px-2 py-0.5 text-xs"
          />
          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              disabled={pending}
              className="rounded bg-emerald-600/80 px-2 py-0.5 text-xs"
              onClick={() => run(() => adminApproveListingAction(row.id))}
            >
              Approve
            </button>
            <button
              type="button"
              disabled={pending}
              className="rounded bg-amber-600/80 px-2 py-0.5 text-xs"
              onClick={() => run(() => adminRejectListingAction(row.id, reason))}
            >
              Reject
            </button>
            <button
              type="button"
              disabled={pending}
              className="rounded bg-red-700/80 px-2 py-0.5 text-xs"
              onClick={() => run(() => adminSuspendListingAction(row.id, reason))}
            >
              Suspend
            </button>
            <button
              type="button"
              disabled={pending}
              className="rounded bg-white/10 px-2 py-0.5 text-xs"
              onClick={() => run(() => adminRestoreListingAction(row.id))}
            >
              Restore
            </button>
            <button
              type="button"
              disabled={pending}
              className="rounded bg-red-950 px-2 py-0.5 text-xs"
              onClick={() => run(() => adminDeleteListingAction(row.id, reason))}
            >
              Delete
            </button>
          </div>
        </div>
      </td>
    </tr>
  );
}