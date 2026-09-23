"use client";

import Link from "next/link";
import { useState } from "react";

import {
  bulkAssignAction,
  bulkDeleteAction,
  bulkStageAction,
} from "@/app/(app)/[orgSlug]/crm/actions";
import { StageBadge } from "@/components/crm/stage-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Table, Td, Th, Thead, Tr } from "@/components/ui/misc";
import { STAGE_LABELS, STAGES, formatBudget, type Stage } from "@/lib/crm/domain";
import type { ClientSummary } from "@/lib/crm/queries/clients";
import { formatDateTime } from "@/lib/utils";
import { toast } from "sonner";

type ClientsTableProps = {
  orgSlug: string;
  items: ClientSummary[];
  canAssign: boolean;
  canDelete: boolean;
  members: { userId: string; name: string }[];
};

export function ClientsTable({
  orgSlug,
  items,
  canAssign,
  canDelete,
  members,
}: ClientsTableProps) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function runBulk(form: HTMLFormElement) {
    setBusy(true);
    const data = new FormData(form);
    data.set("orgSlug", orgSlug);
    for (const id of selected) data.append("clientIds", id);
    const action = form.dataset.action;
    const result =
      action === "assign"
        ? await bulkAssignAction(data)
        : action === "stage"
          ? await bulkStageAction(data)
          : await bulkDeleteAction(data);
    setBusy(false);
    if (result.status === "success") {
      toast.success(result.message);
      setSelected(new Set());
      setConfirmDelete(false);
    } else {
      toast.error(result.message ?? "Action failed.");
    }
  }

  if (items.length === 0) {
    return (
      <p className="rounded-[var(--radius-lg)] border border-dashed border-border px-6 py-12 text-center text-[13px] text-muted-foreground">
        No records match your filters. Try clearing search or create a new client.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {selected.size > 0 && (canAssign || canDelete) ? (
        <div className="flex flex-wrap items-center gap-2 rounded-[var(--radius-md)] border border-border bg-subtle/60 px-3 py-2 text-[13px]">
          <span className="font-medium">{selected.size} selected</span>
          {canAssign ? (
            <form
              data-action="assign"
              className="flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void runBulk(e.currentTarget);
              }}
            >
              <select
                name="assignedAgentId"
                className="h-8 rounded border border-border bg-background px-2 text-[12px]"
                defaultValue=""
              >
                <option value="">Unassign</option>
                {members.map((m) => (
                  <option key={m.userId} value={m.userId}>
                    {m.name}
                  </option>
                ))}
              </select>
              <Button type="submit" size="sm" variant="secondary" disabled={busy}>
                Assign
              </Button>
            </form>
          ) : null}
          {canAssign ? (
            <form
              data-action="stage"
              className="flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void runBulk(e.currentTarget);
              }}
            >
              <select
                name="stage"
                className="h-8 rounded border border-border bg-background px-2 text-[12px]"
                defaultValue="contacted"
              >
                {STAGES.map((stage) => (
                  <option key={stage} value={stage}>
                    {STAGE_LABELS[stage]}
                  </option>
                ))}
              </select>
              <Button type="submit" size="sm" variant="secondary" disabled={busy}>
                Move stage
              </Button>
            </form>
          ) : null}
          {canDelete ? (
            <Button
              size="sm"
              variant="danger"
              disabled={busy}
              onClick={() => setConfirmDelete(true)}
            >
              Delete
            </Button>
          ) : null}
        </div>
      ) : null}

      <div className="overflow-hidden rounded-[var(--radius-lg)] border border-border bg-card">
        <Table>
          <Thead>
            <Tr>
              <Th className="w-10">
                <span className="sr-only">Select</span>
              </Th>
              <Th>Name</Th>
              <Th>Stage</Th>
              <Th className="hidden md:table-cell">Budget</Th>
              <Th className="hidden lg:table-cell">Agent</Th>
              <Th className="hidden sm:table-cell">Activity</Th>
            </Tr>
          </Thead>
          <tbody>
            {items.map((client) => (
              <Tr key={client.id} className="group">
                <Td>
                  <input
                    type="checkbox"
                    checked={selected.has(client.id)}
                    onChange={() => toggle(client.id)}
                    aria-label={`Select ${client.name}`}
                    className="size-4 rounded border-border"
                  />
                </Td>
                <Td>
                  <Link
                    href={`/${orgSlug}/clients/${client.id}`}
                    className="font-medium text-foreground hover:text-brand"
                  >
                    {client.name}
                  </Link>
                  {client.email ? (
                    <p className="text-[12px] text-muted-foreground">{client.email}</p>
                  ) : null}
                </Td>
                <Td>
                  <StageBadge stage={client.stage as Stage} />
                </Td>
                <Td className="hidden md:table-cell text-muted-foreground">
                  {formatBudget(client.budgetMin, client.budgetMax, client.budgetCurrency) ??
                    "—"}
                </Td>
                <Td className="hidden lg:table-cell text-muted-foreground">
                  {client.assignedAgentName ?? "Unassigned"}
                </Td>
                <Td className="hidden sm:table-cell text-[12px] text-muted-foreground">
                  {formatDateTime(client.lastActivityAt)}
                </Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </div>

      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {selected.size} client(s)?</DialogTitle>
            <DialogDescription>
              This removes their notes, tasks, and activity history. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
            <form
              data-action="delete"
              onSubmit={(e) => {
                e.preventDefault();
                void runBulk(e.currentTarget);
              }}
            >
              <Button type="submit" variant="danger" disabled={busy}>
                Delete permanently
              </Button>
            </form>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
