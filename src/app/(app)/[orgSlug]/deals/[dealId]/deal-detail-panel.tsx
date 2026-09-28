"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import {
  deleteDealAction,
  transitionDealStatusAction,
  updateDealAction,
  uploadDealDocumentAction,
} from "@/app/(app)/[orgSlug]/deals/actions";
import { DealStatusBadge } from "@/components/deals/deal-status-badge";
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
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import {
  DEAL_ACTIVITY_LABELS,
  DEAL_STATUS_LABELS,
  formatCommissionSummary,
  isTerminalDealStatus,
  type DealStatus,
} from "@/lib/deals/domain";
import type { DealActivityRow } from "@/lib/db/schema";
import type { DealDetail, DealDocumentView } from "@/lib/deals/queries/deals";
import type { NotaryAppointmentView } from "@/lib/notary/queries";
import { TRANSACTION_LABELS } from "@/lib/properties/domain";
import { formatDate, formatDateTime } from "@/lib/utils";

import { CommissionSplitsSection } from "@/components/agency/commission-splits-section";
import { NotaryAppointmentSection } from "./notary-appointment-section";

type DealDetailPanelProps = {
  orgSlug: string;
  deal: DealDetail;
  appointment: NotaryAppointmentView | null;
  activities: DealActivityRow[];
  documents: DealDocumentView[];
  commissionSplits: import("@/lib/agency/commission-splits").CommissionSplitView[];
  members: { userId: string; name: string }[];
  canEdit: boolean;
  canClose: boolean;
  canDelete: boolean;
};

export function DealDetailPanel(props: DealDetailPanelProps) {
  const { orgSlug, deal, appointment, activities, documents, commissionSplits, members, canEdit, canClose, canDelete } =
    props;
  const router = useRouter();
  const [confirmClose, setConfirmClose] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [busy, setBusy] = useState(false);

  const commissionSummary = formatCommissionSummary({
    agreedPrice: deal.agreedPrice,
    currency: deal.currency,
    commissionType: deal.commissionType as "percentage" | "fixed",
    commissionValue: deal.commissionValue,
    commissionAmount: deal.commissionAmount,
    transactionType: deal.transactionType,
  });

  async function runStatus(status: DealStatus, cancellationReason?: string) {
    setBusy(true);
    const fd = new FormData();
    fd.set("orgSlug", orgSlug);
    fd.set("dealId", deal.id);
    fd.set("status", status);
    if (cancellationReason) fd.set("cancellationReason", cancellationReason);
    const result = await transitionDealStatusAction(fd);
    setBusy(false);
    if (result.status === "success") {
      toast.success(result.message);
      router.refresh();
    } else toast.error(result.message);
  }

  const nextStatuses: DealStatus[] = [];
  if (!isTerminalDealStatus(deal.status)) {
    if (deal.status === "draft") nextStatuses.push("negotiating");
    if (deal.status === "negotiating") nextStatuses.push("under_contract", "draft");
    if (deal.status === "under_contract") nextStatuses.push("negotiating");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-[-0.02em]">Deal</h1>
            <DealStatusBadge status={deal.status} />
          </div>
          <p className="mt-1 text-[13px] text-muted-foreground">
            {TRANSACTION_LABELS[deal.transactionType]} · Updated {formatDateTime(deal.updatedAt)}
          </p>
          <p className="text-[12px] text-muted-foreground">
            Created by {deal.createdByName ?? "Unknown"} · Assigned agent{" "}
            {deal.assignedAgentName ?? "Unassigned"}
          </p>
        </div>
        {canDelete && deal.status !== "closed" ? (
          <Button
            variant="danger"
            size="sm"
            disabled={busy}
            onClick={async () => {
              if (!confirm("Delete this deal permanently?")) return;
              setBusy(true);
              const fd = new FormData();
              fd.set("orgSlug", orgSlug);
              fd.set("dealId", deal.id);
              const result = await deleteDealAction(fd);
              setBusy(false);
              if (result.status === "success") {
                toast.success(result.message);
                router.push(`/${orgSlug}/deals`);
              } else toast.error(result.message);
            }}
          >
            Delete
          </Button>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Client</CardTitle>
          </CardHeader>
          <CardContent className="text-[13px]">
            <Link href={`/${orgSlug}/clients/${deal.clientId}`} className="font-medium hover:underline">
              {deal.clientName}
            </Link>
            <p className="text-muted-foreground">Stage: {deal.clientStage}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Property</CardTitle>
          </CardHeader>
          <CardContent className="text-[13px]">
            <Link
              href={`/${orgSlug}/properties/${deal.propertyId}`}
              className="font-medium hover:underline"
            >
              {deal.propertyTitle}
            </Link>
            <p className="text-muted-foreground">Listing status: {deal.propertyStatus}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Commission summary</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-[15px] font-medium tabular-nums">{commissionSummary}</p>
          {deal.coAgentId || deal.referralAgentId ? (
            <p className="mt-2 text-[12px] text-muted-foreground">
              Co-agent / referral recorded for reporting (no split calculation in this release).
            </p>
          ) : null}
        </CardContent>
      </Card>

      <CommissionSplitsSection
        orgSlug={orgSlug}
        dealId={deal.id}
        splits={commissionSplits}
        members={members}
        canEdit={canEdit}
      />

      {!isTerminalDealStatus(deal.status) && (canEdit || canClose) ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Status</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {nextStatuses.map((s) =>
              canEdit ? (
                <Button
                  key={s}
                  size="sm"
                  variant="secondary"
                  disabled={busy}
                  onClick={() => runStatus(s)}
                >
                  → {DEAL_STATUS_LABELS[s]}
                </Button>
              ) : null,
            )}
            {canClose ? (
              <>
                <Button size="sm" variant="primary" disabled={busy} onClick={() => setConfirmClose(true)}>
                  Close deal
                </Button>
                <Button size="sm" variant="ghost" disabled={busy} onClick={() => setConfirmCancel(true)}>
                  Cancel deal
                </Button>
              </>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {deal.status === "cancelled" && deal.cancellationReason ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Cancellation</CardTitle>
          </CardHeader>
          <CardContent className="text-[13px]">{deal.cancellationReason}</CardContent>
        </Card>
      ) : null}

      {canEdit && !isTerminalDealStatus(deal.status) ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Edit fields</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              className="space-y-3"
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                const fd = new FormData(e.currentTarget);
                fd.set("orgSlug", orgSlug);
                fd.set("dealId", deal.id);
                const result = await updateDealAction(fd);
                setBusy(false);
                if (result.status === "success") {
                  toast.success(result.message);
                  router.refresh();
                } else toast.error(result.message);
              }}
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Agreed price">
                  {({ id, describedBy }) => (
                    <Input
                      id={id}
                      name="agreedPrice"
                      defaultValue={deal.agreedPrice ?? ""}
                      aria-describedby={describedBy}
                    />
                  )}
                </Field>
                <Field label="Commission value">
                  {({ id, describedBy }) => (
                    <Input
                      id={id}
                      name="commissionValue"
                      defaultValue={deal.commissionValue ?? ""}
                      aria-describedby={describedBy}
                    />
                  )}
                </Field>
              </div>
              <input type="hidden" name="commissionType" value={deal.commissionType} />
              <input type="hidden" name="currency" value={deal.currency} />
              <input type="hidden" name="clientId" value={deal.clientId} />
              <input type="hidden" name="propertyId" value={deal.propertyId} />
              <input type="hidden" name="transactionType" value={deal.transactionType} />
              <Field label="Notes">
                {({ id, describedBy }) => (
                  <Textarea
                    id={id}
                    name="notes"
                    rows={3}
                    defaultValue={deal.notes ?? ""}
                    aria-describedby={describedBy}
                  />
                )}
              </Field>
              <Button type="submit" size="sm" variant="secondary" disabled={busy}>
                Save changes
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <NotaryAppointmentSection
        orgSlug={orgSlug}
        dealId={deal.id}
        dealStatus={deal.status}
        appointment={appointment}
        canEdit={canEdit}
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Documents</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {documents.length === 0 ? (
            <p className="text-[13px] text-muted-foreground">No documents yet.</p>
          ) : (
            <ul className="divide-y divide-border text-[13px]">
              {documents.map((doc) => (
                <li key={doc.id} className="flex justify-between py-2">
                  <a href={doc.url} className="text-brand hover:underline" target="_blank" rel="noreferrer">
                    {doc.label}
                  </a>
                  <span className="text-muted-foreground">{formatDate(doc.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
          {canEdit && !isTerminalDealStatus(deal.status) ? (
            <form
              className="flex flex-col gap-2 sm:flex-row sm:items-end"
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                const fd = new FormData(e.currentTarget);
                fd.set("orgSlug", orgSlug);
                fd.set("dealId", deal.id);
                const result = await uploadDealDocumentAction(fd);
                setBusy(false);
                if (result.status === "success") {
                  toast.success(result.message);
                  router.refresh();
                } else toast.error(result.message);
              }}
            >
              <Field label="Label">
                {({ id, describedBy }) => (
                  <Input id={id} name="label" defaultValue="Contract" required aria-describedby={describedBy} />
                )}
              </Field>
              <Field label="File" className="flex-1">
                {({ id, describedBy }) => (
                  <Input id={id} name="file" type="file" required aria-describedby={describedBy} />
                )}
              </Field>
              <Button type="submit" size="sm" disabled={busy}>
                Upload
              </Button>
            </form>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Timeline</CardTitle>
        </CardHeader>
        <CardContent>
          {activities.length === 0 ? (
            <p className="text-[13px] text-muted-foreground">No activity yet.</p>
          ) : (
            <ul className="space-y-3">
              {activities.map((a) => (
                <li key={a.id} className="text-[13px]">
                  <p className="font-medium">
                    {DEAL_ACTIVITY_LABELS[a.type as keyof typeof DEAL_ACTIVITY_LABELS] ?? a.type}
                  </p>
                  <p>{a.summary}</p>
                  <time className="text-[12px] text-muted-foreground">
                    {formatDateTime(a.occurredAt)}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Dialog open={confirmClose} onOpenChange={setConfirmClose}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Close this deal?</DialogTitle>
            <DialogDescription>
              This marks the property sold/rented, sets the client to Won if needed, and cannot be
              undone easily.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setConfirmClose(false)}>
              Back
            </Button>
            <Button
              variant="primary"
              disabled={busy}
              onClick={async () => {
                setConfirmClose(false);
                await runStatus("closed");
              }}
            >
              Confirm close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmCancel} onOpenChange={setConfirmCancel}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel this deal?</DialogTitle>
            <DialogDescription>
              The deal stays visible for reporting. Property and client records are not reverted.
            </DialogDescription>
          </DialogHeader>
          <Field label="Reason">
            {({ id, describedBy }) => (
              <Textarea
                id={id}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                rows={3}
                required
                aria-describedby={describedBy}
              />
            )}
          </Field>
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setConfirmCancel(false)}>
              Back
            </Button>
            <Button
              variant="danger"
              disabled={busy || !cancelReason.trim()}
              onClick={async () => {
                setConfirmCancel(false);
                await runStatus("cancelled", cancelReason.trim());
              }}
            >
              Confirm cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
