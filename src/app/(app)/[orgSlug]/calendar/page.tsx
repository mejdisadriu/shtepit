import { requireOrg } from "@/lib/authz/guards";
import { listClients } from "@/lib/crm/queries/clients";
import { clientListQuerySchema } from "@/lib/validation/crm";
import { propertyListQuerySchema } from "@/lib/validation/properties";
import { listMembers } from "@/lib/organizations/queries";
import { listProperties } from "@/lib/properties/queries/properties";
import {
  canCreateViewing,
  canFilterViewingsByAnyAgent,
} from "@/lib/viewings/authorization";
import { listViewingsInRange, listViewingsSorted } from "@/lib/viewings/queries";

import { CalendarPageClient, startOfWeek } from "./calendar-page-client";

export default async function CalendarPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<{ week?: string; agent?: string; view?: string }>;
}) {
  const { orgSlug } = await params;
  const sp = await searchParams;
  const context = await requireOrg(orgSlug, "viewing:read");

  const weekParam = sp.week ? new Date(`${sp.week}T12:00:00`) : new Date();
  const weekStart = startOfWeek(weekParam);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 7);

  const canFilter = canFilterViewingsByAnyAgent(context.role);
  const filterAgentId = canFilter ? (sp.agent ?? null) : null;

  const mode = sp.view === "list" ? "list" : "week";

  const [viewings, members, clientsResult, propertiesResult] = await Promise.all([
    mode === "list"
      ? listViewingsSorted(context.organization.id, context.role, context.user.id, {
          filterAgentId,
        })
      : listViewingsInRange(
          context.organization.id,
          context.role,
          context.user.id,
          { from: weekStart, to: weekEnd },
          filterAgentId,
        ),
    listMembers(context.organization.id),
    listClients(
      context.organization.id,
      clientListQuerySchema.parse({ sort: "name", dir: "asc", pageSize: 100 }),
    ),
    listProperties(
      context.organization.id,
      propertyListQuerySchema.parse({ sort: "title", dir: "asc", pageSize: 100 }),
    ),
  ]);

  const clients = clientsResult.items.map((c) => ({ id: c.id, name: c.name }));
  const properties = propertiesResult.items.map((p) => ({ id: p.id, title: p.title }));

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <CalendarPageClient
        orgSlug={orgSlug}
        weekStartIso={weekStart.toISOString()}
        viewings={viewings}
        members={members.map((m) => ({ userId: m.userId, name: m.name }))}
        canCreate={canCreateViewing(context.role)}
        canFilterAgents={canFilter}
        currentUserId={context.user.id}
        filterAgentId={filterAgentId}
        mode={mode}
        clients={clients}
        properties={properties}
      />
    </div>
  );
}
