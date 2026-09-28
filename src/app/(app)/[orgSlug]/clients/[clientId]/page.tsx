import { notFound } from "next/navigation";

import { ClientProfile } from "./client-profile";
import {
  canAssignClients,
  canDeleteClient,
  canUpdateClient,
} from "@/lib/crm/authorization";
import { canCreateDeal } from "@/lib/deals/authorization";
import { getClientById } from "@/lib/crm/queries/clients";
import {
  listActivitiesForClient,
  listNotesForClient,
  listTasksForClient,
} from "@/lib/crm/queries/timeline";
import { listMatchesForClient } from "@/lib/matching/queries";
import { requireOrg } from "@/lib/authz/guards";
import { listMembers } from "@/lib/organizations/queries";
import {
  canCreateViewing,
  canDeleteViewing,
  canFilterViewingsByAnyAgent,
  canUpdateAnyViewing,
  canUpdateViewing,
} from "@/lib/viewings/authorization";
import { listViewingsForClient } from "@/lib/viewings/queries";
import { findLatestConversationForClient } from "@/lib/agency/inbox";

export default async function ClientDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string; clientId: string }>;
  searchParams: Promise<{ tab?: string; propertyId?: string }>;
}) {
  const { orgSlug, clientId } = await params;
  const { tab = "overview", propertyId: defaultPropertyIdForViewing } = await searchParams;
  const context = await requireOrg(orgSlug, "client:read");

  const client = await getClientById(context.organization.id, clientId);
  if (!client) notFound();

  const [activities, notes, tasks, members, propertyMatches, viewings, conversationId] =
    await Promise.all([
    listActivitiesForClient(context.organization.id, clientId),
    listNotesForClient(context.organization.id, clientId),
    listTasksForClient(context.organization.id, clientId),
    listMembers(context.organization.id),
    listMatchesForClient(context.organization.id, clientId),
    listViewingsForClient(context.organization.id, context.role, context.user.id, clientId),
    findLatestConversationForClient(context.organization.id, clientId),
  ]);

  const access = { assignedAgentId: client.assignedAgentId };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
      <ClientProfile
        orgSlug={orgSlug}
        client={{
          ...client,
          assignedAgentName: client.assignedAgentName,
          createdByName: client.createdByName,
        }}
        activities={activities}
        notes={notes}
        tasks={tasks}
        canEdit={canUpdateClient(context.role, context.user.id, access)}
        canDelete={canDeleteClient(context.role)}
        canAssign={canAssignClients(context.role)}
        canCreateDeal={canCreateDeal(context.role)}
        members={members.map((m) => ({ userId: m.userId, name: m.name }))}
        tab={tab}
        propertyMatches={propertyMatches}
        viewings={viewings}
        canScheduleViewing={canCreateViewing(context.role)}
        canAssignViewingAgent={canFilterViewingsByAnyAgent(context.role)}
        canDeleteViewing={canDeleteViewing(context.role)}
        canUpdateAnyViewing={canUpdateAnyViewing(context.role)}
        canUpdateOwnViewing={canUpdateViewing(context.role, context.user.id, {
          assignedAgentId: context.user.id,
        })}
        currentUserId={context.user.id}
        defaultPropertyIdForViewing={defaultPropertyIdForViewing ?? null}
        conversationId={conversationId}
      />
    </div>
  );
}
