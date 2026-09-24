"use client";

import { useState } from "react";
import { toast } from "sonner";

import {
  cancelNotaryAppointmentAction,
  confirmNotaryAppointmentAction,
  completeNotaryAppointmentAction,
  rescheduleNotaryAppointmentAction,
  scheduleNotaryAppointmentAction,
} from "@/app/(app)/[orgSlug]/deals/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import {
  canScheduleNotaryOnDeal,
  isActiveNotaryAppointment,
  NOTARY_STATUS_LABELS,
} from "@/lib/notary/domain";
import type { NotaryAppointmentView } from "@/lib/notary/queries";
import type { DealStatus } from "@/lib/deals/domain";
import { formatDateTime } from "@/lib/utils";

function toDatetimeLocalValue(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function NotaryAppointmentSection({
  orgSlug,
  dealId,
  dealStatus,
  appointment,
  canEdit,
}: {
  orgSlug: string;
  dealId: string;
  dealStatus: DealStatus;
  appointment: NotaryAppointmentView | null;
  canEdit: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"schedule" | "reschedule">("schedule");
  const [busy, setBusy] = useState(false);

  const canSchedule = canScheduleNotaryOnDeal(dealStatus) && canEdit;
  const showSchedule =
    canSchedule && (!appointment || appointment.status === "cancelled" || appointment.status === "completed");

  async function submitForm(form: HTMLFormElement) {
    setBusy(true);
    const fd = new FormData(form);
    fd.set("orgSlug", orgSlug);
    fd.set("dealId", dealId);
    const action =
      mode === "schedule" ? scheduleNotaryAppointmentAction : rescheduleNotaryAppointmentAction;
    const result = await action(fd);
    setBusy(false);
    if (result.status === "success") {
      toast.success(result.message);
      setOpen(false);
    } else toast.error(result.message ?? "Could not save.");
  }

  async function runSimple(action: (fd: FormData) => Promise<{ status: string; message?: string }>) {
    setBusy(true);
    const fd = new FormData();
    fd.set("orgSlug", orgSlug);
    fd.set("dealId", dealId);
    const result = await action(fd);
    setBusy(false);
    if (result.status === "success") toast.success(result.message);
    else toast.error(result.message);
  }

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle className="text-base">Notary appointment</CardTitle>
          {showSchedule ? (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setMode("schedule");
                setOpen(true);
              }}
            >
              Schedule
            </Button>
          ) : null}
        </CardHeader>
        <CardContent className="space-y-3 text-[13px]">
          {!appointment ? (
            <p className="text-muted-foreground">
              {canScheduleNotaryOnDeal(dealStatus)
                ? "No appointment yet. Schedule once the deal is under contract."
                : "Available when the deal is under contract."}
            </p>
          ) : (
            <>
              <p>
                <span className="text-muted-foreground">Status:</span>{" "}
                {NOTARY_STATUS_LABELS[appointment.status]}
              </p>
              <p>
                <span className="text-muted-foreground">When:</span>{" "}
                {formatDateTime(appointment.appointmentAt)}
              </p>
              <p>
                <span className="text-muted-foreground">Notary:</span> {appointment.notaryName}
              </p>
              <p>
                <span className="text-muted-foreground">Address:</span> {appointment.notaryAddress}
              </p>
              {appointment.notes ? (
                <p>
                  <span className="text-muted-foreground">Notes:</span> {appointment.notes}
                </p>
              ) : null}

              {canEdit && isActiveNotaryAppointment(appointment.status) ? (
                <div className="flex flex-wrap gap-2 pt-2">
                  {appointment.status === "scheduled" || appointment.status === "rescheduled" ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={busy}
                      onClick={() => runSimple(confirmNotaryAppointmentAction)}
                    >
                      Mark confirmed
                    </Button>
                  ) : null}
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={() => {
                      setMode("reschedule");
                      setOpen(true);
                    }}
                  >
                    Reschedule
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={() => runSimple(cancelNotaryAppointmentAction)}
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={() => runSimple(completeNotaryAppointmentAction)}
                  >
                    Mark completed
                  </Button>
                </div>
              ) : null}
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {mode === "schedule" ? "Schedule notary appointment" : "Reschedule notary appointment"}
            </DialogTitle>
          </DialogHeader>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              submitForm(e.currentTarget);
            }}
          >
            <Field label="Notary / office name" required>
              {({ id }) => (
                <Input
                  id={id}
                  name="notaryName"
                  required
                  defaultValue={appointment?.notaryName ?? ""}
                />
              )}
            </Field>
            <Field label="Address" required>
              {({ id }) => (
                <Input
                  id={id}
                  name="notaryAddress"
                  required
                  defaultValue={appointment?.notaryAddress ?? ""}
                />
              )}
            </Field>
            <Field label="Date & time" required>
              {({ id }) => (
                <Input
                  id={id}
                  name="appointmentAt"
                  type="datetime-local"
                  required
                  defaultValue={
                    appointment ? toDatetimeLocalValue(appointment.appointmentAt) : undefined
                  }
                />
              )}
            </Field>
            <Field label="Notes">
              {({ id }) => (
                <Textarea
                  id={id}
                  name="notes"
                  rows={3}
                  defaultValue={appointment?.notes ?? ""}
                  placeholder="Documents to bring, etc."
                />
              )}
            </Field>
            <DialogFooter className="gap-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Close
              </Button>
              <Button type="submit" variant="primary" loading={busy}>
                Save
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
