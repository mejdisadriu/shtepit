"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useTransition, type ReactNode, useState } from "react";
import { toast } from "sonner";

import {
  addNoteAction,
  createTaskAction,
  deleteClientAction,
  logActivityAction,
  setTaskStatusAction,
  updateClientAction,
} from "@/app/(app)/[orgSlug]/crm/actions";
import { StageBadge } from "@/components/crm/stage-badge";
import { AgencyIosBackBar } from "@/components/shell/agency-ios-back-bar";
import { useAppLocale } from "@/components/marketplace/marketplace-locale-provider";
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
import { EmptyState } from "@/components/ui/feedback";
import { Field, Label } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import {
  ACTIVITY_LABELS,
  LOGGABLE_ACTIVITY_TYPES,
  STAGES,
  STAGE_LABELS,
  formatBedrooms,
  formatBudget,
  languageLabel,
  type Stage,
} from "@/lib/crm/domain";
import type { ActivityRow, NoteRow, TaskRow } from "@/lib/db/schema";
import { MatchList } from "@/components/matching/match-card";
import { BuyerShortlistPanel } from "@/components/agency/buyer-shortlist-panel";
import { ViewingsSection } from "@/components/viewings/viewings-section";
import type { MatchListItem } from "@/lib/matching/match-list-item";
import type { ViewingListItem } from "@/lib/viewings/queries";
import { TRANSACTION_LABELS } from "@/lib/properties/domain";
import { cn, formatDate, formatDateTime } from "@/lib/utils";

type ClientProfileProps = {
  orgSlug: string;
  client: {
    id: string;
    name: string;
    email: string | null;
    phone: string | null;
    preferredLanguage: string | null;
    budgetMin: string | null;
    budgetMax: string | null;
    budgetCurrency: string;
    preferredLocations: string[];
    propertyTypes: string[];
    bedroomsMin: number | null;
    bedroomsMax: number | null;
    requirements: string | null;
    desiredTransactionType: string | null;
    urgency: string;
    stage: string;
    source: string | null;
    assignedAgentId: string | null;
    assignedAgentName: string | null;
    whatsappPhone: string | null;
    whatsappConsentAt: Date | null;
    createdByName: string | null;
    lastActivityAt: Date;
    createdAt: Date;
  };
  activities: ActivityRow[];
  notes: NoteRow[];
  tasks: TaskRow[];
  canEdit: boolean;
  canDelete: boolean;
  canAssign: boolean;
  canCreateDeal?: boolean;
  members: { userId: string; name: string }[];
  tab: string;
  propertyMatches: MatchListItem[];
  viewings: ViewingListItem[];
  canScheduleViewing: boolean;
  canAssignViewingAgent: boolean;
  canDeleteViewing: boolean;
  canUpdateAnyViewing: boolean;
  canUpdateOwnViewing: boolean;
  currentUserId: string;
  defaultPropertyIdForViewing?: string | null;
  conversationId?: string | null;
};

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "requirements", label: "Requirements" },
  { id: "activity", label: "Activity" },
  { id: "tasks", label: "Tasks" },
  { id: "notes", label: "Notes" },
  { id: "properties", label: "Properties" },
  { id: "viewings", label: "Viewings" },
] as const;

export function ClientProfile(props: ClientProfileProps) {
  const { orgSlug, client, tab } = props;
  const router = useRouter();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, startTransition] = useTransition();

  const { app: t } = useAppLocale();

  const base = `/${orgSlug}/clients/${client.id}`;

  return (
    <div className="space-y-6">
      <AgencyIosBackBar href={`/${orgSlug}/clients`} label={t.nav.items.clients} />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-[-0.02em]">{client.name}</h1>
            <StageBadge stage={client.stage as Stage} />
          </div>
          <p className="mt-1 text-[13px] text-muted-foreground">
            {client.email ?? "No email"} · {client.phone ?? "No phone"} · Last activity{" "}
            {formatDateTime(client.lastActivityAt)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {props.conversationId ? (
            <Button asChild variant="secondary" size="sm">
              <Link href={`/${orgSlug}/conversations/${props.conversationId}`}>Open inbox</Link>
            </Button>
          ) : null}
          {props.canCreateDeal &&
          (client.stage === "won" || client.stage === "offer" || client.stage === "viewing") ? (
            <Button asChild variant="primary" size="sm">
              <Link href={`/${orgSlug}/deals/new?clientId=${client.id}`}>Create deal</Link>
            </Button>
          ) : null}
          {props.canDelete ? (
            <Button variant="danger" size="sm" onClick={() => setConfirmDelete(true)}>
              Delete
            </Button>
          ) : null}
        </div>
      </div>

      <nav className="flex flex-wrap gap-1 border-b border-border pb-px" aria-label="Profile sections">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={`${base}?tab=${t.id}`}
            className={cn(
              "rounded-t-[var(--radius-md)] px-3 py-2 text-[13px] font-medium transition-colors",
              tab === t.id
                ? "bg-card text-foreground shadow-[inset_0_-2px_0_0_var(--color-brand)]"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {tab === "overview" ? <OverviewTab {...props} pending={pending} startTransition={startTransition} /> : null}
      {tab === "requirements" ? <RequirementsTab client={client} /> : null}
      {tab === "activity" ? <ActivityTab {...props} /> : null}
      {tab === "tasks" ? <TasksTab {...props} /> : null}
      {tab === "notes" ? <NotesTab {...props} /> : null}
      {tab === "properties" ? (
        <PropertiesTab
          orgSlug={orgSlug}
          clientId={client.id}
          clientName={client.name}
          matches={props.propertyMatches}
          canShare={props.canEdit}
        />
      ) : null}
      {tab === "viewings" ? (
        <ViewingsSection
          orgSlug={orgSlug}
          viewings={props.viewings}
          canCreate={props.canScheduleViewing}
          canEdit={(v) =>
            props.canUpdateAnyViewing ||
            (props.canUpdateOwnViewing && v.assignedAgentId === props.currentUserId)
          }
          canDelete={props.canDeleteViewing}
          scheduleDefaults={{
            clientId: client.id,
            propertyId: props.defaultPropertyIdForViewing ?? undefined,
            assignedAgentId: client.assignedAgentId ?? props.currentUserId,
          }}
          members={props.members}
          canAssignOtherAgents={props.canAssignViewingAgent}
          scheduleProperties={props.propertyMatches.map((m) => ({
            id: m.property.id,
            title: m.property.title,
          }))}
        />
      ) : null}

      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {client.name}?</DialogTitle>
            <DialogDescription>
              This permanently removes notes, tasks, and timeline entries. This action cannot be
              undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                const fd = new FormData();
                fd.set("orgSlug", orgSlug);
                fd.set("clientId", client.id);
                startTransition(async () => {
                  const result = await deleteClientAction(fd);
                  if (result.status === "success") {
                    toast.success(result.message);
                    router.push(`/${orgSlug}/clients`);
                  } else toast.error(result.message);
                });
              }}
            >
              Delete permanently
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function OverviewTab({
  orgSlug,
  client,
  canEdit,
  canAssign,
  members,
  pending,
  startTransition,
}: ClientProfileProps & {
  pending: boolean;
  startTransition: ReturnType<typeof useTransition>[1];
}) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-[13px]">
          <Row label="Created by">{client.createdByName ?? "Unknown"}</Row>
          <Row label="Assigned">{client.assignedAgentName ?? "Unassigned"}</Row>
          <Row label="Language">{languageLabel(client.preferredLanguage) ?? "—"}</Row>
          <Row label="Urgency">{client.urgency}</Row>
          <Row label="Source">{client.source ?? "—"}</Row>
          <Row label="Created">{formatDate(client.createdAt)}</Row>
        </CardContent>
      </Card>

      {canEdit ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Quick update</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                fd.set("orgSlug", orgSlug);
                fd.set("clientId", client.id);
                startTransition(async () => {
                  const result = await updateClientAction({ status: "idle" }, fd);
                  if (result.status === "success") toast.success(result.message);
                  else toast.error(result.message ?? "Could not save.");
                });
              }}
            >
              <input type="hidden" name="name" value={client.name} />
              <input type="hidden" name="email" value={client.email ?? ""} />
              <input type="hidden" name="phone" value={client.phone ?? ""} />
              <input type="hidden" name="requirements" value={client.requirements ?? ""} />
              <input type="hidden" name="budgetMin" value={client.budgetMin ?? ""} />
              <input type="hidden" name="budgetMax" value={client.budgetMax ?? ""} />
              <input type="hidden" name="budgetCurrency" value={client.budgetCurrency} />
              <input type="hidden" name="bedroomsMin" value={client.bedroomsMin ?? ""} />
              <input type="hidden" name="bedroomsMax" value={client.bedroomsMax ?? ""} />
              <input
                type="hidden"
                name="desiredTransactionType"
                value={client.desiredTransactionType ?? ""}
              />
              <input type="hidden" name="urgency" value={client.urgency} />
              <input type="hidden" name="preferredLocations" value={client.preferredLocations.join(", ")} />
              {client.propertyTypes.map((t) => (
                <input key={t} type="hidden" name="propertyTypes[]" value={t} />
              ))}

              <div className="space-y-1.5">
                <Label htmlFor="stage">Stage</Label>
                <select
                  id="stage"
                  name="stage"
                  defaultValue={client.stage}
                  className="h-10 w-full rounded-[var(--radius-md)] border border-border bg-background px-3 text-sm"
                >
                  {STAGES.map((s) => (
                    <option key={s} value={s}>
                      {STAGE_LABELS[s]}
                    </option>
                  ))}
                </select>
              </div>

              {canAssign ? (
                <div className="space-y-1.5">
                  <Label htmlFor="assignedAgentId">Assigned agent</Label>
                  <select
                    id="assignedAgentId"
                    name="assignedAgentId"
                    defaultValue={client.assignedAgentId ?? ""}
                    className="h-10 w-full rounded-[var(--radius-md)] border border-border bg-background px-3 text-sm"
                  >
                    <option value="">Unassigned</option>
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
                  value={client.assignedAgentId ?? ""}
                />
              )}

              <Field label="WhatsApp number">
                {({ id }) => (
                  <Input
                    id={id}
                    name="whatsappPhone"
                    defaultValue={client.whatsappPhone ?? ""}
                    placeholder="+38344123456"
                  />
                )}
              </Field>
              <label className="flex items-start gap-3 text-[13px]">
                <input
                  type="checkbox"
                  name="whatsappConsent"
                  value="on"
                  defaultChecked={Boolean(client.whatsappConsentAt)}
                  className="mt-0.5"
                />
                <span>Client agrees to WhatsApp alerts about matching listings</span>
              </label>

              <Button type="submit" size="sm" loading={pending}>
                Save changes
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

function RequirementsTab({ client }: { client: ClientProfileProps["client"] }) {
  return (
    <Card>
      <CardContent className="space-y-4 pt-6 text-[13px]">
        <Row label="Budget">
          {formatBudget(client.budgetMin, client.budgetMax, client.budgetCurrency) ?? "Not set"}
        </Row>
        <Row label="Transaction">
          {client.desiredTransactionType
            ? TRANSACTION_LABELS[client.desiredTransactionType as keyof typeof TRANSACTION_LABELS]
            : "Unknown"}
        </Row>
        <Row label="Locations">
          {client.preferredLocations.length > 0
            ? client.preferredLocations.join(", ")
            : "Not set"}
        </Row>
        <Row label="Property types">
          {client.propertyTypes.length > 0 ? client.propertyTypes.join(", ") : "Not set"}
        </Row>
        <Row label="Bedrooms">
          {formatBedrooms(client.bedroomsMin, client.bedroomsMax) ?? "Not set"}
        </Row>
        <div>
          <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
            Requirements
          </p>
          <p className="mt-2 whitespace-pre-wrap leading-relaxed">
            {client.requirements?.trim() || "No requirements recorded yet."}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function ActivityTab({ orgSlug, client, activities, canEdit }: ClientProfileProps) {
  return (
    <div className="space-y-4">
      {canEdit ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Log activity</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              className="grid gap-3 sm:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                fd.set("orgSlug", orgSlug);
                fd.set("clientId", client.id);
                void logActivityAction(fd).then((r) => {
                  if (r.status === "success") toast.success(r.message);
                  else toast.error(r.message);
                });
              }}
            >
              <div className="space-y-1.5">
                <Label htmlFor="type">Type</Label>
                <select
                  id="type"
                  name="type"
                  className="h-10 w-full rounded-[var(--radius-md)] border border-border bg-background px-3 text-sm"
                >
                  {LOGGABLE_ACTIVITY_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {ACTIVITY_LABELS[t]}
                    </option>
                  ))}
                </select>
              </div>
              <Field label="Summary">
                {({ id }) => (
                  <Input id={id} name="summary" required placeholder="Spoke about budget" />
                )}
              </Field>
              <Field label="Detail" className="sm:col-span-2">
                {({ id }) => <Textarea id={id} name="detail" rows={2} />}
              </Field>
              <Button type="submit" size="sm">
                Add to timeline
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <ul className="space-y-3">
        {activities.length === 0 ? (
          <EmptyState title="No activity yet" description="Calls, emails, and stage changes appear here." />
        ) : (
          activities.map((item) => (
            <li
              key={item.id}
              className="rounded-[var(--radius-md)] border border-border bg-card px-4 py-3"
            >
              <p className="text-[13px] font-medium">{item.summary}</p>
              <p className="text-[11px] text-muted-foreground">
                {ACTIVITY_LABELS[item.type as keyof typeof ACTIVITY_LABELS] ?? item.type} ·{" "}
                {formatDateTime(item.occurredAt)}
              </p>
              {item.detail ? (
                <p className="mt-2 text-[12px] text-muted-foreground">{item.detail}</p>
              ) : null}
            </li>
          ))
        )}
      </ul>
    </div>
  );
}

function TasksTab({ orgSlug, client, tasks, canEdit }: ClientProfileProps) {
  const [optimistic, setOptimistic] = useOptimistic(tasks);

  return (
    <div className="space-y-4">
      {canEdit ? (
        <Card>
          <CardContent className="pt-6">
            <form
              className="flex flex-col gap-3 sm:flex-row"
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                fd.set("orgSlug", orgSlug);
                fd.set("clientId", client.id);
                void createTaskAction(fd).then((r) => {
                  if (r.status === "success") toast.success(r.message);
                  else toast.error(r.message);
                });
              }}
            >
              <Input name="title" placeholder="Follow up on viewing…" required className="flex-1" />
              <Button type="submit" size="sm">
                Add task
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <ul className="space-y-2">
        {optimistic.map((task) => (
          <li
            key={task.id}
            className="flex items-start gap-3 rounded-[var(--radius-md)] border border-border bg-card px-3 py-2"
          >
            <input
              type="checkbox"
              checked={task.status === "done"}
              disabled={!canEdit}
              onChange={() => {
                const next = task.status === "done" ? "open" : "done";
                setOptimistic(
                  optimistic.map((t) =>
                    t.id === task.id
                      ? { ...t, status: next, completedAt: next === "done" ? new Date() : null }
                      : t,
                  ),
                );
                const fd = new FormData();
                fd.set("orgSlug", orgSlug);
                fd.set("clientId", client.id);
                fd.set("taskId", task.id);
                fd.set("status", next);
                void setTaskStatusAction(fd);
              }}
              className="mt-1 size-4"
            />
            <div>
              <p
                className={cn(
                  "text-[13px] font-medium",
                  task.status === "done" && "text-muted-foreground line-through",
                )}
              >
                {task.title}
              </p>
              {task.dueAt ? (
                <p className="text-[11px] text-muted-foreground">Due {formatDate(task.dueAt)}</p>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function NotesTab({ orgSlug, client, notes, canEdit }: ClientProfileProps) {
  return (
    <div className="space-y-4">
      {canEdit ? (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            fd.set("orgSlug", orgSlug);
            fd.set("clientId", client.id);
            void addNoteAction(fd).then((r) => {
              if (r.status === "success") {
                toast.success(r.message);
                e.currentTarget.reset();
              } else toast.error(r.message);
            });
          }}
        >
          <Textarea name="body" rows={3} placeholder="Write a note…" required />
          <Button type="submit" size="sm">
            Add note
          </Button>
        </form>
      ) : null}

      <ul className="space-y-3">
        {notes.length === 0 ? (
          <EmptyState title="No notes" description="Notes stay with this client forever." />
        ) : (
          notes.map((note) => (
            <li
              key={note.id}
              className="rounded-[var(--radius-md)] border border-border bg-card px-4 py-3 text-[13px] whitespace-pre-wrap"
            >
              {note.body}
              <p className="mt-2 text-[11px] text-muted-foreground">
                {formatDateTime(note.createdAt)}
              </p>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}

function PropertiesTab({
  orgSlug,
  clientId,
  clientName,
  matches,
  canShare,
}: {
  orgSlug: string;
  clientId: string;
  clientName: string;
  matches: MatchListItem[];
  canShare: boolean;
}) {
  return (
    <div className="space-y-6">
      <BuyerShortlistPanel
        orgSlug={orgSlug}
        clientId={clientId}
        clientName={clientName}
        matches={matches}
        canShare={canShare}
      />
      <MatchList
        orgSlug={orgSlug}
        items={matches}
        focus="property"
        emptyTitle="No matching properties"
        emptyDescription="Update requirements or listings to generate matches."
      />
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex gap-4">
      <span className="w-28 shrink-0 text-muted-foreground">{label}</span>
      <span className="text-foreground">{children}</span>
    </div>
  );
}
