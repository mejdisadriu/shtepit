"use client";

import { useRouter, useSearchParams } from "next/navigation";

export function AdminDashboardFilters({ cities }: { cities: string[] }) {
  const router = useRouter();
  const sp = useSearchParams();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const params = new URLSearchParams();
    const city = String(fd.get("city") ?? "");
    const from = String(fd.get("from") ?? "");
    const to = String(fd.get("to") ?? "");
    if (city) params.set("city", city);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    router.push(`/admin?${params.toString()}`);
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-wrap items-end gap-2 text-sm">
      <label className="platform-admin-muted flex flex-col gap-1">
        City
        <select
          name="city"
          defaultValue={sp.get("city") ?? ""}
          className="rounded border border-white/10 bg-white/5 px-2 py-1 text-white"
        >
          <option value="">All</option>
          {cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>
      <label className="platform-admin-muted flex flex-col gap-1">
        From
        <input
          type="date"
          name="from"
          defaultValue={sp.get("from") ?? ""}
          className="rounded border border-white/10 bg-white/5 px-2 py-1 text-white"
        />
      </label>
      <label className="platform-admin-muted flex flex-col gap-1">
        To
        <input
          type="date"
          name="to"
          defaultValue={sp.get("to") ?? ""}
          className="rounded border border-white/10 bg-white/5 px-2 py-1 text-white"
        />
      </label>
      <button
        type="submit"
        className="rounded bg-white/10 px-3 py-1.5 font-medium hover:bg-white/15"
      >
        Apply
      </button>
    </form>
  );
}