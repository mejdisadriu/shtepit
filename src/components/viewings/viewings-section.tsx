"use client";

import Link from "next/link";
import { CalendarPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import {
  cancelViewingAction,
  completeViewingAction,
  confirmViewingAction,
  deleteViewingAction,
  markViewingNoShowAction,
  scheduleViewingAction,
} from "@/app/(app)/[orgSlug]/calendar/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Alert } from "@/components/ui/feedback";
import { Label } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { DEFAULT_VIEWING_DURATION_MINUTES, VIEWING_STATUS_LABELS } from "@/lib/viewings/domain";
import type { ViewingListItem } from "@/lib/viewings/queries";
import { viewingIcsHref } from "@/lib/viewings/ics-link";
import { formatDateTime } from "@/lib/utils";
import type { ViewingConflict } from "@/lib/viewings/conflicts";

function toDatetimeLocalValue(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

type ScheduleDefaults = {
  clientId?: string;
  propertyId?: string;
  assignedAgentId?: string;
};

export function ScheduleViewingDialog({
  orgSlug,
  open,
  onOpenChange,
  members,
  canAssignOtherAgents,
  defaults,
  properties,
  clients,
}: {
  orgSlug: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  members: { userId: string; name: string }[];
  canAssignOtherAgents: boolean;
  defaults?: ScheduleDefaults;
  /** When set, property is fixed (select hidden). */
  properties?: { id: string; title: string }[];
  clients?: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [conflicts, setConflicts] = useState<ViewingConflict[] | null>(null);
  const [confirmDespite, setConfirmDespite] = useState(false);

  const [defaultStart] = useState(() => {
    const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
    d.setMinutes(0, 0, 0);
    return d;
  });

  async function submit(form: HTMLFormElement) {
    setBusy(true);
    const fd = new FormData(form);
    fd.set("orgSlug", orgSlug);
    if (confirmDespite) fd.set("confirmDespiteConflicts", "true");
    const result = await scheduleViewingAction(fd);
    setBusy(false);

    if (result.status === "conflict") {
      setConflicts(result.conflicts ?? []);
      toast.warning(result.message ?? "Scheduling conflict");
      return;
    }
    if (result.status === "success") {
      toast.success(result.message);
      setConflicts(null);
      setConfirmDespite(false);
      onOpenChange(false);
      router.refresh();
      return;
    }
    toast.error(result.message ?? "Could not schedule viewing.");
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) {
          setConflicts(null);
          setConfirmDespite(false);
        }
        onOpenChange(v);
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Schedule viewing</DialogTitle>
          <DialogDescription>
            Client and property are required. You will be warned about overlapping viewings.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void submit(e.currentTarget);
          }}
        >
          {clients && clients.length > 0 && !defaults?.clientId ? (
            <div className="space-y-1">
              <Label htmlFor="clientId">Client</Label>
              <select
                id="clientId"
                name="clientId"
                required
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-[13px]"
                defaultValue={defaults?.clientId ?? ""}
              >
                <option value="" disabled>
                  Select client
                </option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <input type="hidden" name="clientId" value={defaults?.clientId ?? ""} />
          )}

          {properties && properties.length > 0 && !defaults?.propertyId ? (
            <div className="space-y-1">
              <Label htmlFor="propertyId">Property</Label>
              <select
                id="propertyId"
                name="propertyId"
                required
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-[13px]"
                defaultValue={defaults?.propertyId ?? ""}
              >
                <option value="" disabled>
                  Select property
                </option>
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <input type="hidden" name="propertyId" value={defaults?.propertyId ?? ""} />
          )}

          <div className="space-y-1">
            <Label htmlFor="startsAt">Date & time</Label>
            <Input
              id="startsAt"
              name="startsAt"
              type="datetime-local"
              required
              defaultValue={toDatetimeLocalValue(defaultStart)}
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="durationMinutes">Duration (minutes)</Label>
            <Input
              id="durationMinutes"
              name="durationMinutes"
              type="number"
              min={5}
              max={480}
              defaultValue={DEFAULT_VIEWING_DURATION_MINUTES}
            />
          </div>

          {canAssignOtherAgents ? (
            <div className="space-y-1">
              <Label htmlFor="assignedAgentId">Assigned agent</Label>
              <select
                id="assignedAgentId"
                name="assignedAgentId"
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-[13px]"
                defaultValue={defaults?.assignedAgentId ?? members[0]?.userId ?? ""}
              >
                {members.map((m) => (
                  <option key={m.userId} value={m.userId}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <input
              type="hidden"
              name="assignedAgentId"
              value={defaults?.assignedAgentId ?? members[0]?.userId ?? ""}
            />
          )}

          <div className="space-y-1">
            <Label htmlFor="notes">Notes</Label>
            <Textarea id="notes" name="notes" rows={3} placeholder="Optional instructions" />
          </div>

          {conflicts && conflicts.length > 0 ? (
            <Alert tone="warning" title="Scheduling conflict">
              <ul className="mt-2 list-disc space-y-1 pl-4 text-[13px]">
                {conflicts.map((c) => (
                  <li key={`${c.kind}-${c.viewingId}`}>{c.label}</li>
                ))}
              </ul>
              <label className="mt-3 flex items-center gap-2 text-[13px]">
                <input
                  type="checkbox"
                  checked={confirmDespite}
                  onChange={(e) => setConfirmDespite(e.target.checked)}
                />
                Schedule anyway
              </label>
            </Alert>
          ) : null}

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy || (conflicts !== null && !confirmDespite)}>
              {conflicts ? "Confirm schedule" : "Schedule"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ViewingsSection({
  orgSlug,
  viewings,
  canCreate,
  canEdit,
  canDelete,
  scheduleDefaults,
  members,
  canAssignOtherAgents,
  title = "Viewings",
  scheduleClients,
  scheduleProperties,
}: {
  orgSlug: string;
  viewings: ViewingListItem[];
  canCreate: boolean;
  canEdit: (viewing: ViewingListItem) => boolean;
  canDelete: boolean;
  scheduleDefaults?: ScheduleDefaults;
  members: { userId: string; name: string }[];
  canAssignOtherAgents: boolean;
  title?: string;
  scheduleClients?: { id: string; name: string }[];
  scheduleProperties?: { id: string; title: string }[];
}) {
  const router = useRouter();
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const upcoming = viewings.filter((v) => v.startsAt >= new Date() && v.status !== "cancelled");
  const past = viewings.filter((v) => v.startsAt < new Date() || v.status === "cancelled");

  async function runAction(
    viewingId: string,
    action: (fd: FormData) => Promise<{ status: string; message?: string }>,
  ) {
    setBusyId(viewingId);
    const fd = new FormData();
    fd.set("orgSlug", orgSlug);
    fd.set("viewingId", viewingId);
    const result = await action(fd);
    setBusyId(null);
    if (result.status === "success") {
      toast.success(result.message);
      router.refresh();
    } else toast.error(result.message);
  }

  function renderRow(v: ViewingListItem) {
    const editable = canEdit(v);
    return (
      <li
        key={v.id}
        className="flex flex-col gap-2 rounded-lg border border-border/60 p-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="min-w-0 space-y-1">
          <p className="font-medium text-[13px]">
            {formatDateTime(v.startsAt)} · {v.durationMinutes} min
          </p>
          <p className="text-[13px] text-muted-foreground">
            {v.propertyTitle} · {VIEWING_STATUS_LABELS[v.status]}
          </p>
          {v.assignedAgentName ? (
            <p className="text-[12px] text-muted-foreground">Agent: {v.assignedAgentName}</p>
          ) : null}
          <Link
            href={`/${orgSlug}/calendar?view=${v.id}`}
            className="text-[12px] text-brand hover:underline"
          >
            Open in calendar
          </Link>
          {v.status !== "cancelled" && v.status !== "cancelled_by_user" && v.status !== "cancelled_by_agency" ? (
            <a
              href={viewingIcsHref(orgSlug, v.id)}
              className="ml-3 inline-flex items-center gap-1 text-[12px] text-brand hover:underline"
            >
              <CalendarPlus className="size-3.5" aria-hidden />
              Add to calendar (.ics)
            </a>
          ) : null}
        </div>
        {editable ? (
          <div className="flex flex-wrap gap-1">
            {v.status === "scheduled" ? (
              <Button
                size="sm"
                variant="secondary"
                disabled={busyId === v.id}
                onClick={() => void runAction(v.id, confirmViewingAction)}
              >
                Confirm
              </Button>
            ) : null}
            {v.status === "scheduled" || v.status === "confirmed" ? (
              <>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={busyId === v.id}
                  onClick={() => void runAction(v.id, completeViewingAction)}
                >
                  Completed
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={busyId === v.id}
                  onClick={() => void runAction(v.id, markViewingNoShowAction)}
                >
                  No-show
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={busyId === v.id}
                  onClick={() => void runAction(v.id, cancelViewingAction)}
                >
                  Cancel
                </Button>
              </>
            ) : null}
            {canDelete ? (
              <Button
                size="sm"
                variant="danger"
                disabled={busyId === v.id}
                onClick={() => void runAction(v.id, deleteViewingAction)}
              >
                Delete
              </Button>
            ) : null}
          </div>
        ) : null}
      </li>
    );
  }

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle className="text-base">{title}</CardTitle>
          {canCreate ? (
            <Button size="sm" variant="secondary" onClick={() => setScheduleOpen(true)}>
              Schedule viewing
            </Button>
          ) : null}
        </CardHeader>
        <CardContent className="space-y-4">
          {viewings.length === 0 ? (
            <p className="text-[13px] text-muted-foreground">No viewings yet.</p>
          ) : (
            <>
              {upcoming.length > 0 ? (
                <div>
                  <p className="mb-2 text-[12px] font-medium uppercase tracking-wide text-muted-foreground">
                    Upcoming
                  </p>
                  <ul className="space-y-2">{upcoming.map(renderRow)}</ul>
                </div>
              ) : null}
              {past.length > 0 ? (
                <div>
                  <p className="mb-2 text-[12px] font-medium uppercase tracking-wide text-muted-foreground">
                    Past & cancelled
                  </p>
                  <ul className="space-y-2">{past.map(renderRow)}</ul>
                </div>
              ) : null}
            </>
          )}
        </CardContent>
      </Card>

      {canCreate ? (
        <ScheduleViewingDialog
          orgSlug={orgSlug}
          open={scheduleOpen}
          onOpenChange={setScheduleOpen}
          members={members}
          canAssignOtherAgents={canAssignOtherAgents}
          defaults={scheduleDefaults}
          clients={scheduleClients}
          properties={scheduleProperties}
        />
      ) : null}
    </>
  );
}
