/**
 * Live notary appointment verification.
 *
 *   NODE_ENV=development pnpm verify:notary-workflow
 */
import { and, eq, inArray, notInArray } from "drizzle-orm";
import { readFile } from "node:fs/promises";
import path from "node:path";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { describe, expect, it } from "vitest";

import { createDeal, transitionDealStatus } from "@/lib/deals/mutations/deals";
import {
  cancelNotaryAppointment,
  rescheduleNotaryAppointment,
  scheduleNotaryAppointment,
} from "@/lib/notary/mutations";
import { processNotaryAppointmentReminders } from "@/lib/notifications/notary-reminders";
import { saveUserNotificationSettings } from "@/lib/notifications/user-settings";
import { parseRole } from "@/lib/authz/roles";
import type { OrgContext } from "@/lib/authz/guards";
import type { Database } from "@/lib/db/client";
import {
  clients,
  deals,
  memberships,
  notaryAppointments,
  organizations,
  properties,
  schema,
  users,
} from "@/lib/db/schema";

const ORG_SLUG = process.env.VERIFY_NOTARY_ORG ?? "kosova-estate";
const live = Boolean(process.env.DATABASE_URL);

describe.skipIf(!live)("live notary workflow (Phase 10)", () => {
  it("schedules, reminds, and cancels with outbox output", async () => {
    const sqlClient = postgres(process.env.DATABASE_URL!, { max: 1 });
    const db = drizzle(sqlClient, { schema }) as unknown as Database;

    const [org] = await db
      .select()
      .from(organizations)
      .where(eq(organizations.slug, ORG_SLUG))
      .limit(1);
    expect(org).toBeTruthy();

    const [managerMember] = await db
      .select({ role: memberships.role, userId: memberships.userId, id: memberships.id })
      .from(memberships)
      .where(
        and(
          eq(memberships.organizationId, org!.id),
          inArray(memberships.role, ["owner", "admin", "manager"]),
        ),
      )
      .limit(1);
    expect(managerMember).toBeTruthy();
    const [managerUser] = await db
      .select()
      .from(users)
      .where(eq(users.id, managerMember!.userId))
      .limit(1);
    expect(managerUser).toBeTruthy();

    const managerContext: OrgContext = {
      user: managerUser!,
      organization: {
        id: org!.id,
        name: org!.name,
        slug: org!.slug,
        logo: org!.logo,
      },
      role: parseRole(managerMember!.role),
      membershipId: managerMember!.id,
    };

    let dealRow = await db
      .select({
        id: deals.id,
        clientId: deals.clientId,
        assignedAgentId: deals.assignedAgentId,
        status: deals.status,
      })
      .from(deals)
      .where(and(eq(deals.organizationId, org!.id), eq(deals.status, "under_contract")))
      .limit(1)
      .then((rows) => rows[0]);

    if (!dealRow) {
      const [candidate] = await db
        .select({
          id: deals.id,
          clientId: deals.clientId,
          assignedAgentId: deals.assignedAgentId,
          status: deals.status,
        })
        .from(deals)
        .where(
          and(
            eq(deals.organizationId, org!.id),
            notInArray(deals.status, ["closed", "cancelled"]),
          ),
        )
        .limit(1);

      if (candidate) {
        if (candidate.status === "draft") {
          await transitionDealStatus(managerContext, candidate.id, { status: "negotiating" });
        }
        if (candidate.status !== "under_contract") {
          await transitionDealStatus(managerContext, candidate.id, { status: "under_contract" });
        }
        dealRow = {
          id: candidate.id,
          clientId: candidate.clientId,
          assignedAgentId: candidate.assignedAgentId,
          status: "under_contract",
        };
      } else {
        const [client] = await db
          .select({ id: clients.id })
          .from(clients)
          .where(eq(clients.organizationId, org!.id))
          .limit(1);
        const [property] = await db
          .select({ id: properties.id, transactionType: properties.transactionType })
          .from(properties)
          .where(
            and(
              eq(properties.organizationId, org!.id),
              inArray(properties.status, ["active", "reserved", "draft"]),
            ),
          )
          .limit(1);
        expect(client).toBeTruthy();
        expect(property).toBeTruthy();

        const { id: newDealId } = await createDeal(managerContext, {
          clientId: client!.id,
          propertyId: property!.id,
          transactionType: property!.transactionType as "sale" | "rent",
          currency: "EUR",
          commissionType: "percentage",
          commissionValue: "2.5",
          agreedPrice: "100000",
          assignedAgentId: managerContext.user.id,
          coAgentId: null,
          referralAgentId: null,
          notes: "Live notary verification deal",
          expectedCloseDate: null,
        });
        await transitionDealStatus(managerContext, newDealId, { status: "negotiating" });
        await transitionDealStatus(managerContext, newDealId, { status: "under_contract" });
        dealRow = {
          id: newDealId,
          clientId: client!.id,
          assignedAgentId: managerContext.user.id,
          status: "under_contract",
        };
      }
    }

    const deal = dealRow!;

    const members = await db
      .select({ userId: memberships.userId, role: memberships.role, id: memberships.id })
      .from(memberships)
      .where(eq(memberships.organizationId, org!.id));
    const agentMember =
      members.find((m) => m.userId === deal.assignedAgentId) ??
      members.find((m) => parseRole(m.role) === "agent");
    expect(agentMember).toBeTruthy();

    const [agentUser] = await db
      .select()
      .from(users)
      .where(eq(users.id, agentMember!.userId))
      .limit(1);
    expect(agentUser).toBeTruthy();

    const agentMembership = members.find((m) => m.userId === agentMember!.userId);

    const agentPhone = process.env.VERIFY_NOTARY_AGENT_PHONE ?? "+38344100888";
    const clientPhone = process.env.VERIFY_NOTARY_CLIENT_PHONE ?? "+38344100887";

    await db
      .update(clients)
      .set({ whatsappPhone: clientPhone, whatsappConsentAt: new Date() })
      .where(eq(clients.id, deal.clientId));

    await saveUserNotificationSettings(agentMember!.userId, {
      whatsappPhone: agentPhone,
      whatsappConsent: true,
      preferences: {
        marketplace_inquiry: false,
        deal_status_change: false,
        task_reminder: false,
      },
    });

    const context: OrgContext = {
      user: agentUser!,
      organization: {
        id: org!.id,
        name: org!.name,
        slug: org!.slug,
        logo: org!.logo,
      },
      role: parseRole(agentMembership?.role ?? "owner"),
      membershipId: agentMembership?.id ?? managerMember!.id,
    };

    await db.delete(notaryAppointments).where(eq(notaryAppointments.dealId, deal.id));

    const scheduleAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await scheduleNotaryAppointment(context, deal.id, {
      notaryName: "Live Verify Notary",
      notaryAddress: "Pristina Center",
      appointmentAt: scheduleAt,
      notes: "Phase 10 live verify",
    });

    const waPath = path.join(process.cwd(), ".data", "dev-whatsapp-outbox.jsonl");
    const mailPath = path.join(process.cwd(), ".data", "dev-outbox.jsonl");
    const waAfterSchedule = await readFile(waPath, "utf8");
    const scheduleLines = waAfterSchedule.trim().split("\n").slice(-2);
    console.log("--- schedule whatsapp ---", scheduleLines.join("\n"));

    process.env.NOTARY_REMINDER_HOURS_BEFORE = "24";
    const reminderResult = await processNotaryAppointmentReminders({ graceMinutes: 90 });
    console.log("--- reminder run ---", reminderResult);
    const waAfterReminder = await readFile(waPath, "utf8");
    console.log("--- last whatsapp line ---", waAfterReminder.trim().split("\n").pop());

    await rescheduleNotaryAppointment(context, deal.id, {
      notaryName: "Live Verify Notary",
      notaryAddress: "New Address 2",
      appointmentAt: new Date(Date.now() + 30 * 60 * 60 * 1000),
      notes: "Rescheduled",
    });
    const waAfterReschedule = await readFile(waPath, "utf8");
    console.log("--- reschedule whatsapp ---", waAfterReschedule.trim().split("\n").pop());

    await cancelNotaryAppointment(context, deal.id);
    const waAfterCancel = await readFile(waPath, "utf8");
    console.log("--- cancel whatsapp ---", waAfterCancel.trim().split("\n").pop());

    let mailTail = "";
    try {
      mailTail = (await readFile(mailPath, "utf8")).trim().split("\n").pop() ?? "";
      console.log("--- last email outbox ---", mailTail);
    } catch {
      // no email outbox
    }

    expect(waAfterSchedule).toContain("Live Verify Notary");
    expect(waAfterCancel).toContain("cancelled");

    await sqlClient.end();
  });
});
