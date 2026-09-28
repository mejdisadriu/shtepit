"use client";

import Link from "next/link";
import { useTransition } from "react";
import { toast } from "sonner";

import { replyConversationAction } from "@/app/(app)/[orgSlug]/agency/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/input";
import type { ConversationListItem, ConversationMessage } from "@/lib/agency/inbox";
import { formatDateTime } from "@/lib/utils";

export function ConversationThread({
  orgSlug,
  conversation,
  messages,
}: {
  orgSlug: string;
  conversation: ConversationListItem;
  messages: ConversationMessage[];
}) {
  const [pending, startTransition] = useTransition();

  return (
    <div className="space-y-6">
      <div>
        <Link href={`/${orgSlug}/conversations`} className="text-[13px] text-brand hover:underline">
          ← Inbox
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-[-0.02em]">{conversation.clientName}</h1>
        <p className="text-[13px] text-muted-foreground">
          {conversation.channel}
          {conversation.subject ? ` · ${conversation.subject}` : ""}
        </p>
        <Link
          href={`/${orgSlug}/clients/${conversation.clientId}`}
          className="mt-1 inline-block text-[13px] font-medium text-brand hover:underline"
        >
          Open client profile
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-[15px]">Messages</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {messages.map((m) => (
            <div
              key={m.id}
              className={
                m.direction === "inbound"
                  ? "rounded-[var(--radius-md)] bg-muted/50 px-3 py-2"
                  : "ml-8 rounded-[var(--radius-md)] border border-border px-3 py-2"
              }
            >
              <p className="text-[11px] font-medium text-muted-foreground">
                {m.direction === "inbound" ? "Client" : (m.authorName ?? "Agent")} ·{" "}
                {formatDateTime(m.createdAt)}
              </p>
              <p className="mt-1 whitespace-pre-wrap text-[13px]">{m.body}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      <form
        className="space-y-3"
        action={async (formData) => {
          startTransition(async () => {
            const result = await replyConversationAction(formData);
            if (result.status === "success") toast.success(result.message);
            else toast.error(result.message);
          });
        }}
      >
        <input type="hidden" name="orgSlug" value={orgSlug} />
        <input type="hidden" name="conversationId" value={conversation.id} />
        <Textarea name="body" rows={4} placeholder="Write a reply…" required />
        <Button type="submit" size="sm" disabled={pending}>
          Send reply
        </Button>
      </form>
    </div>
  );
}
