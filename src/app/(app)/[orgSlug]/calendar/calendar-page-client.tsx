"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { ScheduleViewingDialog } from "@/components/viewings/viewings-section";
import { viewingIcsHref } from "@/lib/viewings/ics-link";
import { Button } from "@/components/ui/button";
import { VIEWING_STATUS_LABELS } from "@/lib/viewings/domain";
import type { ViewingListItem } from "@/lib/viewings/queries";
import { cn, formatDateTime } from "@/lib/utils";

const HOUR_START = 8;
const HOUR_END = 20;

function startOfWeek(d: Date): Date {
  const date = new Date(d);
  const day = date.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + diff);
  date.setHours(0, 0, 0, 0);
  return date;
}

function addDays(d: Date, days: number): Date {
  const n = new Date(d);
  n.setDate(n.getDate() + days);
  return n;
}

function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function CalendarPageClient({
  orgSlug,
  weekStartIso,
  viewings,
  members,
  canCreate,
  canFilterAgents,
  currentUserId,
  filterAgentId,
  mode,
  clients,
  properties,
}: {
  orgSlug: string;
  weekStartIso: string;
  viewings: ViewingListItem[];
  members: { userId: string; name: string }[];
  canCreate: boolean;
  canFilterAgents: boolean;
  currentUserId: string;
  filterAgentId: string | null;
  mode: "week" | "list";
  clients: { id: string; name: string }[];
  properties: { id: string; title: string }[];
}) {
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const weekStart = useMemo(() => new Date(weekStartIso), [weekStartIso]);
  const days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart],
  );

  const hours = Array.from({ length: HOUR_END - HOUR_START + 1 }, (_, i) => HOUR_START + i);

  const prevWeek = addDays(weekStart, -7).toISOString().slice(0, 10);
  const nextWeek = addDays(weekStart, 7).toISOString().slice(0, 10);

  function buildHref(overrides: Record<string, string | undefined>) {
    const params = new URLSearchParams();
    params.set("week", weekStartIso.slice(0, 10));
    if (filterAgentId) params.set("agent", filterAgentId);
    if (mode === "list") params.set("view", "list");
    for (const [k, v] of Object.entries(overrides)) {
      if (v === undefined) params.delete(k);
      else params.set(k, v);
    }
    return `/${orgSlug}/calendar?${params.toString()}`;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em]">Calendar & viewings</h1>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Week of {formatDateTime(weekStart).split(",")[0]}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canFilterAgents ? (
            <select
              className="rounded-md border border-border bg-background px-2 py-1.5 text-[13px]"
              value={filterAgentId ?? ""}
              onChange={(e) => {
                const v = e.target.value;
                window.location.href = buildHref({ agent: v || undefined });
              }}
            >
              <option value="">All agents</option>
              {members.map((m) => (
                <option key={m.userId} value={m.userId}>
                  {m.name}
                </option>
              ))}
            </select>
          ) : null}
          <Button asChild variant="ghost" size="sm">
            <Link href={buildHref({ week: prevWeek })}>Previous</Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link href={buildHref({ week: nextWeek })}>Next</Link>
          </Button>
          <Button asChild variant={mode === "week" ? "secondary" : "ghost"} size="sm">
            <Link href={buildHref({ view: undefined })}>Week</Link>
          </Button>
          <Button asChild variant={mode === "list" ? "secondary" : "ghost"} size="sm">
            <Link href={buildHref({ view: "list" })}>List</Link>
          </Button>
          {canCreate ? (
            <Button size="sm" onClick={() => setScheduleOpen(true)}>
              Schedule viewing
            </Button>
          ) : null}
        </div>
      </div>

      {mode === "list" ? (
        <div className="overflow-hidden rounded-lg border border-border">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-border bg-muted/40 text-[12px] uppercase text-muted-foreground">
              <tr>
                <th className="px-3 py-2">When</th>
                <th className="px-3 py-2">Client</th>
                <th className="px-3 py-2">Property</th>
                <th className="px-3 py-2">Agent</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Calendar</th>
              </tr>
            </thead>
            <tbody>
              {viewings.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-6 text-muted-foreground">
                    No viewings in this range.
                  </td>
                </tr>
              ) : (
                viewings.map((v) => (
                  <tr key={v.id} className="border-b border-border/60 last:border-0">
                    <td className="px-3 py-2 whitespace-nowrap">{formatDateTime(v.startsAt)}</td>
                    <td className="px-3 py-2">{v.clientName}</td>
                    <td className="px-3 py-2">{v.propertyTitle}</td>
                    <td className="px-3 py-2">{v.assignedAgentName ?? "—"}</td>
                    <td className="px-3 py-2">{VIEWING_STATUS_LABELS[v.status]}</td>
                    <td className="px-3 py-2">
                      {v.status !== "cancelled" &&
                      v.status !== "cancelled_by_user" &&
                      v.status !== "cancelled_by_agency" ? (
                        <a
                          href={viewingIcsHref(orgSlug, v.id)}
                          className="text-brand hover:underline"
                        >
                          .ics
                        </a>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <div
            className="grid min-w-[720px]"
            style={{
              gridTemplateColumns: `56px repeat(7, minmax(0, 1fr))`,
            }}
          >
            <div className="border-b border-r border-border bg-muted/30 p-2" />
            {days.map((day) => (
              <div
                key={day.toISOString()}
                className="border-b border-r border-border bg-muted/30 p-2 text-center text-[12px] font-medium last:border-r-0"
              >
                {day.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
              </div>
            ))}

            {hours.map((hour) => (
              <div key={hour} className="contents">
                <div className="border-b border-r border-border px-1 py-2 text-[11px] text-muted-foreground">
                  {hour}:00
                </div>
                {days.map((day) => {
                  const slotViewings = viewings.filter(
                    (v) => sameDay(v.startsAt, day) && v.startsAt.getHours() === hour,
                  );
                  return (
                    <div
                      key={`${day.toISOString()}-${hour}`}
                      className="relative min-h-[52px] border-b border-r border-border/60 p-0.5 last:border-r-0"
                    >
                      {slotViewings.map((v) => (
                        <div
                          key={v.id}
                          className={cn(
                            "mb-0.5 rounded px-1 py-0.5 text-[10px] leading-tight",
                            v.status === "cancelled"
                              ? "bg-muted text-muted-foreground line-through"
                              : "bg-brand/15 text-foreground",
                          )}
                          title={`${v.clientName} · ${v.propertyTitle}`}
                        >
                          <span className="font-medium">{v.clientName}</span>
                          <br />
                          {v.propertyTitle}
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      {canCreate ? (
        <ScheduleViewingDialog
          orgSlug={orgSlug}
          open={scheduleOpen}
          onOpenChange={setScheduleOpen}
          members={members}
          canAssignOtherAgents={canFilterAgents}
          defaults={{ assignedAgentId: filterAgentId ?? currentUserId }}
          clients={clients}
          properties={properties}
        />
      ) : null}
    </div>
  );
}

export { startOfWeek };
