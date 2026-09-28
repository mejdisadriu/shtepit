import type { Metadata } from "next";
import Link from "next/link";
import { Users } from "lucide-react";

import { AuditEventsTable } from "@/components/audit/audit-events-table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/feedback";
import { PageHeader, Table, Td, Th, Thead, Tr } from "@/components/ui/misc";
import { listAuditEventsByActionPrefix } from "@/lib/audit/log";
import { requireOrg } from "@/lib/authz/guards";
import { can } from "@/lib/authz/permissions";
import { ROLE_LABELS } from "@/lib/authz/roles";
import { listMembers } from "@/lib/organizations/queries";
import { formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Members & audit" };

export default async function OverviewMembersPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  const context = await requireOrg(orgSlug, "organization:read");
  const canReadAudit = can(context.role, "audit_log:read");

  const [members, auditEvents] = await Promise.all([
    listMembers(context.organization.id),
    canReadAudit
      ? listAuditEventsByActionPrefix(context.organization.id, "member.", 200)
      : Promise.resolve([]),
  ]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Members"
        description="Everyone in this agency, plus a full audit trail of invitations, roles, and access changes."
        actions={
          <Button asChild variant="secondary" size="sm">
            <Link href={`/${orgSlug}/settings/members`}>
              <Users aria-hidden />
              Manage members
            </Link>
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Team ({members.length})</CardTitle>
          <CardDescription>Name, role, and when they joined.</CardDescription>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          {members.length === 0 ? (
            <div className="px-5 pb-5">
              <EmptyState title="No members" description="Invite colleagues from Settings → Members." />
            </div>
          ) : (
            <Table>
              <Thead>
                <tr>
                  <Th>Name</Th>
                  <Th>Email</Th>
                  <Th>Role</Th>
                  <Th>Joined</Th>
                </tr>
              </Thead>
              <tbody>
                {members.map((m) => (
                  <Tr key={m.membershipId}>
                    <Td className="font-semibold text-foreground">{m.name}</Td>
                    <Td className="text-muted-foreground">{m.email}</Td>
                    <Td className="text-foreground">{ROLE_LABELS[m.role]}</Td>
                    <Td className="whitespace-nowrap text-muted-foreground">
                      {formatDateTime(m.joinedAt)}
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Member audit log</CardTitle>
          <CardDescription>
            Who did what — invites, role changes, removals — newest first (up to 200 entries).
          </CardDescription>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          {!canReadAudit ? (
            <div className="px-5 pb-5 text-[13px] text-muted-foreground">
              Your role cannot view the full audit log. Ask an owner or admin.
            </div>
          ) : auditEvents.length === 0 ? (
            <div className="px-5 pb-5">
              <EmptyState title="No member events yet" description="Activity will appear here as people join or change roles." />
            </div>
          ) : (
            <AuditEventsTable events={auditEvents} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
