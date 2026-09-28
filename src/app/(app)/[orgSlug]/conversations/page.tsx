import Link from "next/link";

import { PageHeader } from "@/components/ui/misc";
import { requireOrg } from "@/lib/authz/guards";
import { listConversations } from "@/lib/agency/inbox";
import { formatDateTime } from "@/lib/utils";

export default async function ConversationsPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  const context = await requireOrg(orgSlug, "client:read");

  const filterOwn =
    context.role === "agent" || context.role === "assistant"
      ? context.user.id
      : undefined;

  const conversations = await listConversations(context.organization.id, {
    assignedAgentId: filterOwn,
  });

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6">
      <PageHeader
        title="Conversations"
        description="Every client message in one inbox — marketplace inquiries, manual notes, and replies."
      />

      {conversations.length === 0 ? (
        <p className="text-[13px] text-muted-foreground">No conversations yet.</p>
      ) : (
        <ul className="divide-y divide-border rounded-[var(--radius-lg)] border border-border bg-surface">
          {conversations.map((c) => (
            <li key={c.id}>
              <Link
                href={`/${orgSlug}/conversations/${c.id}`}
                className="flex flex-col gap-1 px-4 py-3 hover:bg-muted/40 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-medium text-[14px]">
                    {c.clientName}
                    {c.unreadCount > 0 ? (
                      <span className="ml-2 rounded-full bg-brand px-2 py-0.5 text-[11px] font-semibold text-brand-foreground">
                        {c.unreadCount}
                      </span>
                    ) : null}
                  </p>
                  <p className="text-[12px] text-muted-foreground">
                    {c.channel} · {c.lastMessagePreview ?? "—"}
                  </p>
                </div>
                <time className="text-[12px] text-muted-foreground tabular-nums">
                  {formatDateTime(c.lastMessageAt)}
                </time>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
