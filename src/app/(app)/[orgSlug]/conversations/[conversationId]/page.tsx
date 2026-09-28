import { notFound } from "next/navigation";

import { ConversationThread } from "./conversation-thread";
import { getConversationWithMessages, markConversationRead } from "@/lib/agency/inbox";
import { requireOrg } from "@/lib/authz/guards";

export default async function ConversationDetailPage({
  params,
}: {
  params: Promise<{ orgSlug: string; conversationId: string }>;
}) {
  const { orgSlug, conversationId } = await params;
  const context = await requireOrg(orgSlug, "client:read");

  const data = await getConversationWithMessages(context.organization.id, conversationId);
  if (!data) notFound();

  if (data.conversation.unreadCount > 0) {
    await markConversationRead(context.organization.id, conversationId);
    data.conversation.unreadCount = 0;
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6">
      <ConversationThread
        orgSlug={orgSlug}
        conversation={data.conversation}
        messages={data.messages}
      />
    </div>
  );
}
