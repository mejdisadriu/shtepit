import "server-only";

import { and, desc, eq } from "drizzle-orm";

import { logClientActivity } from "@/lib/crm/activity-log";
import { clients, crmConversations, crmMessages, users } from "@/lib/db/schema";
import type { AppTransaction } from "@/lib/db/tenant";
import { withOrgContext } from "@/lib/db/tenant";

export type InboxChannel = "manual" | "whatsapp" | "email" | "marketplace";

export type ConversationListItem = {
  id: string;
  clientId: string;
  clientName: string;
  channel: InboxChannel;
  subject: string | null;
  assignedAgentId: string | null;
  lastMessageAt: Date;
  lastMessagePreview: string | null;
  unreadCount: number;
};

export type ConversationMessage = {
  id: string;
  direction: "inbound" | "outbound";
  body: string;
  authorUserId: string | null;
  authorName: string | null;
  createdAt: Date;
};

function previewBody(body: string, max = 120): string {
  const oneLine = body.replace(/\s+/g, " ").trim();
  return oneLine.length <= max ? oneLine : `${oneLine.slice(0, max - 1)}…`;
}

export async function listConversations(
  organizationId: string,
  options: { assignedAgentId?: string | null; limit?: number } = {},
): Promise<ConversationListItem[]> {
  const limit = Math.min(Math.max(options.limit ?? 50, 1), 100);
  return withOrgContext(organizationId, async (tx) => {
    const where = options.assignedAgentId
      ? and(
          eq(crmConversations.organizationId, organizationId),
          eq(crmConversations.assignedAgentId, options.assignedAgentId),
        )
      : eq(crmConversations.organizationId, organizationId);

    const rows = await tx
      .select({
        id: crmConversations.id,
        clientId: crmConversations.clientId,
        clientName: clients.name,
        channel: crmConversations.channel,
        subject: crmConversations.subject,
        assignedAgentId: crmConversations.assignedAgentId,
        lastMessageAt: crmConversations.lastMessageAt,
        lastMessagePreview: crmConversations.lastMessagePreview,
        unreadCount: crmConversations.unreadCount,
      })
      .from(crmConversations)
      .innerJoin(
        clients,
        and(
          eq(clients.organizationId, crmConversations.organizationId),
          eq(clients.id, crmConversations.clientId),
        ),
      )
      .where(where)
      .orderBy(desc(crmConversations.lastMessageAt))
      .limit(limit);

    return rows.map((r) => ({
      ...r,
      channel: r.channel as InboxChannel,
    }));
  });
}

export async function getConversationWithMessages(
  organizationId: string,
  conversationId: string,
): Promise<
  | {
      conversation: ConversationListItem;
      messages: ConversationMessage[];
    }
  | null
> {
  return withOrgContext(organizationId, async (tx) => {
    const [conv] = await tx
      .select({
        id: crmConversations.id,
        clientId: crmConversations.clientId,
        clientName: clients.name,
        channel: crmConversations.channel,
        subject: crmConversations.subject,
        assignedAgentId: crmConversations.assignedAgentId,
        lastMessageAt: crmConversations.lastMessageAt,
        lastMessagePreview: crmConversations.lastMessagePreview,
        unreadCount: crmConversations.unreadCount,
      })
      .from(crmConversations)
      .innerJoin(
        clients,
        and(
          eq(clients.organizationId, crmConversations.organizationId),
          eq(clients.id, crmConversations.clientId),
        ),
      )
      .where(
        and(
          eq(crmConversations.organizationId, organizationId),
          eq(crmConversations.id, conversationId),
        ),
      )
      .limit(1);

    if (!conv) return null;

    const messages = await tx
      .select({
        id: crmMessages.id,
        direction: crmMessages.direction,
        body: crmMessages.body,
        authorUserId: crmMessages.authorUserId,
        authorName: users.name,
        createdAt: crmMessages.createdAt,
      })
      .from(crmMessages)
      .leftJoin(users, eq(users.id, crmMessages.authorUserId))
      .where(
        and(
          eq(crmMessages.organizationId, organizationId),
          eq(crmMessages.conversationId, conversationId),
        ),
      )
      .orderBy(crmMessages.createdAt);

    return {
      conversation: { ...conv, channel: conv.channel as InboxChannel },
      messages: messages.map((m) => ({
        ...m,
        direction: m.direction as "inbound" | "outbound",
      })),
    };
  });
}

export async function appendInboxMessage(
  tx: AppTransaction,
  input: {
    organizationId: string;
    clientId: string;
    channel: InboxChannel;
    direction: "inbound" | "outbound";
    body: string;
    authorUserId: string | null;
    assignedAgentId?: string | null;
    subject?: string | null;
    logActivity?: boolean;
  },
): Promise<{ conversationId: string; messageId: string }> {
  const trimmed = input.body.trim();
  if (!trimmed) {
    throw new Error("Message body is required");
  }

  let conversationId: string;

  const [existing] = await tx
    .select({ id: crmConversations.id, unreadCount: crmConversations.unreadCount })
    .from(crmConversations)
    .where(
      and(
        eq(crmConversations.organizationId, input.organizationId),
        eq(crmConversations.clientId, input.clientId),
        eq(crmConversations.channel, input.channel),
      ),
    )
    .limit(1);

  const now = new Date();
  const preview = previewBody(trimmed);
  const unreadDelta = input.direction === "inbound" ? 1 : 0;

  if (existing) {
    conversationId = existing.id;
    await tx
      .update(crmConversations)
      .set({
        lastMessageAt: now,
        lastMessagePreview: preview,
        unreadCount: existing.unreadCount + unreadDelta,
        assignedAgentId: input.assignedAgentId ?? undefined,
        subject: input.subject ?? undefined,
        updatedAt: now,
      })
      .where(eq(crmConversations.id, conversationId));
  } else {
    const [created] = await tx
      .insert(crmConversations)
      .values({
        organizationId: input.organizationId,
        clientId: input.clientId,
        channel: input.channel,
        subject: input.subject ?? null,
        assignedAgentId: input.assignedAgentId ?? null,
        lastMessageAt: now,
        lastMessagePreview: preview,
        unreadCount: unreadDelta,
      })
      .returning({ id: crmConversations.id });
    conversationId = created!.id;
  }

  const [message] = await tx
    .insert(crmMessages)
    .values({
      organizationId: input.organizationId,
      conversationId,
      direction: input.direction,
      body: trimmed,
      authorUserId: input.authorUserId,
    })
    .returning({ id: crmMessages.id });

  if (input.logActivity !== false) {
    await logClientActivity(tx, {
      organizationId: input.organizationId,
      clientId: input.clientId,
      type: "inbox_message",
      summary: input.direction === "inbound" ? "Inbound message" : "Outbound message",
      detail: preview,
      actorUserId: input.authorUserId,
      metadata: { conversationId, channel: input.channel },
    });
  }

  return { conversationId, messageId: message!.id };
}

export async function markConversationRead(
  organizationId: string,
  conversationId: string,
): Promise<void> {
  await withOrgContext(organizationId, async (tx) => {
    await tx
      .update(crmConversations)
      .set({ unreadCount: 0, updatedAt: new Date() })
      .where(
        and(
          eq(crmConversations.organizationId, organizationId),
          eq(crmConversations.id, conversationId),
        ),
      );
  });
}

export async function sendAgentReply(
  organizationId: string,
  conversationId: string,
  authorUserId: string,
  body: string,
): Promise<void> {
  await withOrgContext(organizationId, async (tx) => {
    const [conv] = await tx
      .select({
        clientId: crmConversations.clientId,
        channel: crmConversations.channel,
        assignedAgentId: crmConversations.assignedAgentId,
      })
      .from(crmConversations)
      .where(
        and(
          eq(crmConversations.organizationId, organizationId),
          eq(crmConversations.id, conversationId),
        ),
      )
      .limit(1);
    if (!conv) throw new Error("Conversation not found");

    await appendInboxMessage(tx, {
      organizationId,
      clientId: conv.clientId,
      channel: conv.channel as InboxChannel,
      direction: "outbound",
      body,
      authorUserId,
      assignedAgentId: conv.assignedAgentId,
    });
  });
}

export async function findLatestConversationForClient(
  organizationId: string,
  clientId: string,
): Promise<string | null> {
  return withOrgContext(organizationId, async (tx) => {
    const [row] = await tx
      .select({ id: crmConversations.id })
      .from(crmConversations)
      .where(
        and(
          eq(crmConversations.organizationId, organizationId),
          eq(crmConversations.clientId, clientId),
        ),
      )
      .orderBy(desc(crmConversations.lastMessageAt))
      .limit(1);
    return row?.id ?? null;
  });
}