import type { Metadata } from "next";
import { ScrollText } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/feedback";
import { PageHeader, Table, Td, Th, Thead, Tr } from "@/components/ui/misc";
import { listAuditEvents } from "@/lib/audit/log";
import { requireOrg } from "@/lib/authz/guards";
import { formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Audit log" };

export default async function AuditPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  const context = await requireOrg(orgSlug, "audit_log:read");
  const events = await listAuditEvents(context.organization.id, 100);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Audit log"
        description="A record of changes made in this organization. Entries cannot be edited or deleted through the application."
      />

      <Card>
        <CardHeader>
          <CardTitle>Activity</CardTitle>
          <CardDescription>Most recent first, up to 100 entries.</CardDescription>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          {events.length === 0 ? (
            <div className="px-5 pb-5">
              <EmptyState
                icon={ScrollText}
                title="Nothing recorded yet"
                description="Changes to members, roles, and organization settings will be listed here."
              />
            </div>
          ) : (
            <Table>
              <Thead>
                <tr>
                  <Th>Action</Th>
                  <Th>Resource</Th>
                  <Th>Who</Th>
                  <Th>When</Th>
                </tr>
              </Thead>
              <tbody>
                {events.map((event) => (
                  <Tr key={event.id}>
                    <Td className="font-mono text-[12px] text-foreground">
                      {event.action}
                    </Td>
                    <Td className="text-[13px] text-muted-foreground">
                      {event.resourceType}
                    </Td>
                    <Td className="text-[13px] text-muted-foreground">
                      {event.actorName ?? event.actorEmail ?? "System"}
                    </Td>
                    <Td className="text-[13px] whitespace-nowrap text-muted-foreground">
                      {formatDateTime(event.createdAt)}
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
