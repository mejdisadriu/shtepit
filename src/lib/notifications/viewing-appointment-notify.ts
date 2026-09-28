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
import { viewingEndTime } from "@/lib/viewings/domain";

export type ViewingNotifyContext = {
  organizationId: string;
  orgSlug: string;
  viewingId: string;
  viewingHref: string;
  clientName: string;
  clientEmail: string | null;
  clientWhatsappPhone: string | null;
  clientWhatsappConsentAt: Date | null;
  propertyTitle: string;
  propertyAddress: string | null;
  assignedAgentId: string;
  agentEmail: string | null;
  startsAt: Date;
  durationMinutes: number;
  notes: string | null;
};

function appBaseUrl(): string {
  return (env().APP_URL ?? env().AUTH_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

function formatViewingBlock(ctx: ViewingNotifyContext): string {
  const end = viewingEndTime(ctx.startsAt, ctx.durationMinutes);
  const lines = [
    `When: ${formatDateTime(ctx.startsAt)} – ${formatDateTime(end)}`,
    `Property: ${ctx.propertyTitle}`,
    ctx.propertyAddress ? `Address: ${ctx.propertyAddress}` : null,
    `Client: ${ctx.clientName}`,
    ctx.notes ? `Notes: ${ctx.notes}` : null,
    `Details: ${appBaseUrl()}${ctx.viewingHref}`,
  ].filter(Boolean);
  return lines.join("\n");
}

async function notifyClientChannels(
  ctx: ViewingNotifyContext,
  subject: string,
  intro: string,
): Promise<void> {
  const body = `${intro}\n\n${formatViewingBlock(ctx)}`;

  const wa = await sendClientWhatsAppIfConsented(
    {
      whatsappPhone: ctx.clientWhatsappPhone,
      whatsappConsentAt: ctx.clientWhatsappConsentAt,
    },
    `Shtëpit: ${intro}\n\n${formatViewingBlock(ctx)}`,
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
      await sendMail({
        to: ctx.clientEmail,
        subject,
        text: body,
        html: `<p>${intro}</p><pre>${body}</pre>`,
      });
    }
  }
}

async function notifyAssignedAgent(
  ctx: ViewingNotifyContext,
  subject: string,
  intro: string,
): Promise<void> {
  const agentId = ctx.assignedAgentId;

  await runInOrgContext(getDb(), ctx.organizationId, async (tx) => {
    await createNotification(tx, {
      organizationId: ctx.organizationId,
      userId: agentId,
      type: "viewing_appointment",
      title: subject,
      body: intro,
      href: ctx.viewingHref,
    });
  });

  await sendAgentWhatsAppIfConsented({
    userId: agentId,
    text: `Shtëpit: ${intro}\n\n${formatViewingBlock(ctx)}`,
  });

  if (ctx.agentEmail && integrationStatus("email").configured) {
    await sendMail({
      to: ctx.agentEmail,
      subject: `Shtëpit: ${subject}`,
      text: `${intro}\n\n${formatViewingBlock(ctx)}`,
      html: `<p>${intro}</p><pre style="white-space:pre-wrap">${formatViewingBlock(ctx)}</pre>`,
    });
  }
}

export async function notifyViewingBroadcast(
  ctx: ViewingNotifyContext,
  kind: "scheduled" | "cancelled" | "rescheduled" | "reminder",
): Promise<void> {
  const intros: Record<typeof kind, string> = {
    scheduled: "Property viewing scheduled.",
    cancelled: "Property viewing cancelled.",
    rescheduled: "Property viewing rescheduled.",
    reminder: "Reminder: property viewing in about 2 hours.",
  };
  const subjects: Record<typeof kind, string> = {
    scheduled: "Property viewing scheduled",
    cancelled: "Property viewing cancelled",
    rescheduled: "Property viewing rescheduled",
    reminder: "Reminder: property viewing",
  };

  const intro = intros[kind];
  const subject = subjects[kind];

  await notifyClientChannels(ctx, subject, intro);
  await notifyAssignedAgent(ctx, subject, intro);
}

export async function notifyViewingConfirmedAgentOnly(ctx: ViewingNotifyContext): Promise<void> {
  const subject = "Viewing confirmed";
  const intro = `${ctx.propertyTitle} · ${ctx.clientName} · ${formatDateTime(ctx.startsAt)}`;

  await runInOrgContext(getDb(), ctx.organizationId, async (tx) => {
    await createNotification(tx, {
      organizationId: ctx.organizationId,
      userId: ctx.assignedAgentId,
      type: "viewing_appointment",
      title: subject,
      body: intro,
      href: ctx.viewingHref,
    });
  });
}
