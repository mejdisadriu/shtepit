import "server-only";

import { env } from "@/lib/config/env";
import { integrationStatus } from "@/lib/config/integrations";
import { sendMail } from "@/lib/email/mailer";
import { createNotification } from "@/lib/notifications/service";
import { getDb } from "@/lib/db/client";
import { runInOrgContext } from "@/lib/db/tenant";
import {
  sendAgentWhatsAppIfConsented,
  sendClientWhatsAppIfConsented,
} from "@/lib/whatsapp/dispatch";
import { formatDateTime } from "@/lib/utils";

export type NotaryNotifyContext = {
  organizationId: string;
  orgSlug: string;
  dealId: string;
  dealHref: string;
  propertyTitle: string;
  clientName: string;
  clientEmail: string | null;
  clientWhatsappPhone: string | null;
  clientWhatsappConsentAt: Date | null;
  assignedAgentId: string | null;
  agentEmail: string | null;
  notaryName: string;
  notaryAddress: string;
  appointmentAt: Date;
  notes: string | null;
};

function appBaseUrl(): string {
  return (env().APP_URL ?? env().AUTH_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

function formatAppointmentBlock(ctx: NotaryNotifyContext): string {
  const when = formatDateTime(ctx.appointmentAt);
  const lines = [
    `When: ${when}`,
    `Notary: ${ctx.notaryName}`,
    `Address: ${ctx.notaryAddress}`,
    `Property: ${ctx.propertyTitle}`,
    `Client: ${ctx.clientName}`,
    ctx.notes ? `Notes: ${ctx.notes}` : null,
    `Deal: ${appBaseUrl()}${ctx.dealHref}`,
  ].filter(Boolean);
  return lines.join("\n");
}

async function notifyClientChannels(
  ctx: NotaryNotifyContext,
  subject: string,
  intro: string,
): Promise<void> {
  const body = `${intro}\n\n${formatAppointmentBlock(ctx)}`;

  const wa = await sendClientWhatsAppIfConsented(
    {
      whatsappPhone: ctx.clientWhatsappPhone,
      whatsappConsentAt: ctx.clientWhatsappConsentAt,
    },
    `Shtëpit: ${intro}\n\n${formatAppointmentBlock(ctx)}`,
  );

  if (!wa.sent && ctx.clientEmail) {
    if (integrationStatus("email").configured) {
      await sendMail({
        to: ctx.clientEmail,
        subject,
        text: body,
        html: `<p>${intro}</p><pre style="white-space:pre-wrap;font-family:inherit">${body}</pre>`,
      });
    } else if (env().NODE_ENV !== "production") {
      console.warn(`[notary] Would email client ${ctx.clientEmail}: ${subject}`);
      await sendMail({
        to: ctx.clientEmail,
        subject,
        text: body,
        html: `<p>${intro}</p><pre>${body}</pre>`,
      });
    }
  }
}

async function notifyAgentFull(
  ctx: NotaryNotifyContext,
  subject: string,
  intro: string,
): Promise<void> {
  const agentId = ctx.assignedAgentId;
  if (!agentId) return;

  await runInOrgContext(getDb(), ctx.organizationId, async (tx) => {
    await createNotification(tx, {
      organizationId: ctx.organizationId,
      userId: agentId,
      type: "notary_appointment",
      title: subject,
      body: intro,
      href: ctx.dealHref,
    });
  });

  await sendAgentWhatsAppIfConsented({
    userId: agentId,
    text: `Shtëpit: ${intro}\n\n${formatAppointmentBlock(ctx)}`,
  });

  if (ctx.agentEmail && integrationStatus("email").configured) {
    await sendMail({
      to: ctx.agentEmail,
      subject: `Shtëpit: ${subject}`,
      text: `${intro}\n\n${formatAppointmentBlock(ctx)}`,
      html: `<p>${intro}</p><pre style="white-space:pre-wrap">${formatAppointmentBlock(ctx)}</pre>`,
    });
  }
}

export async function notifyNotaryAppointmentBroadcast(
  ctx: NotaryNotifyContext,
  kind: "scheduled" | "cancelled" | "rescheduled" | "reminder",
): Promise<void> {
  const intros: Record<typeof kind, string> = {
    scheduled: "Notary appointment scheduled.",
    cancelled: "Notary appointment cancelled.",
    rescheduled: "Notary appointment rescheduled.",
    reminder: "Reminder: notary appointment coming up.",
  };
  const subjects: Record<typeof kind, string> = {
    scheduled: "Notary appointment scheduled",
    cancelled: "Notary appointment cancelled",
    rescheduled: "Notary appointment rescheduled",
    reminder: "Reminder: notary appointment",
  };

  const intro = intros[kind];
  const subject = subjects[kind];

  await notifyClientChannels(ctx, subject, intro);
  await notifyAgentFull(ctx, subject, intro);
}

export async function notifyNotaryAppointmentConfirmedAgentOnly(
  ctx: NotaryNotifyContext,
): Promise<void> {
  const agentId = ctx.assignedAgentId;
  if (!agentId) return;

  await runInOrgContext(getDb(), ctx.organizationId, async (tx) => {
    await createNotification(tx, {
      organizationId: ctx.organizationId,
      userId: agentId,
      type: "notary_appointment",
      title: "Notary appointment confirmed",
      body: `${ctx.propertyTitle} · ${ctx.clientName} · ${formatDateTime(ctx.appointmentAt)}`,
      href: ctx.dealHref,
    });
  });
}
