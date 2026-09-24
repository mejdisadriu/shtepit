import "server-only";

import { and, eq } from "drizzle-orm";

import { notaryAppointments } from "@/lib/db/schema";
import { withOrgContext } from "@/lib/db/tenant";
import type { NotaryAppointmentStatus } from "@/lib/notary/domain";

export type NotaryAppointmentView = {
  id: string;
  dealId: string;
  notaryName: string;
  notaryAddress: string;
  appointmentAt: Date;
  status: NotaryAppointmentStatus;
  notes: string | null;
  reminderSentAt: Date | null;
  createdById: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export async function getNotaryAppointmentByDealId(
  organizationId: string,
  dealId: string,
): Promise<NotaryAppointmentView | null> {
  return withOrgContext(organizationId, async (tx) => {
    const [row] = await tx
      .select()
      .from(notaryAppointments)
      .where(
        and(
          eq(notaryAppointments.organizationId, organizationId),
          eq(notaryAppointments.dealId, dealId),
        ),
      )
      .limit(1);

    if (!row) return null;

    return {
      id: row.id,
      dealId: row.dealId,
      notaryName: row.notaryName,
      notaryAddress: row.notaryAddress,
      appointmentAt: row.appointmentAt,
      status: row.status as NotaryAppointmentStatus,
      notes: row.notes,
      reminderSentAt: row.reminderSentAt,
      createdById: row.createdById,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  });
}
