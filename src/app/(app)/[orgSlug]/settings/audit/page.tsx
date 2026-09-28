import type { Metadata } from "next";
import { ScrollText } from "lucide-react";

import { AuditEventsTable } from "@/components/audit/audit-events-table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/feedback";
import { PageHeader } from "@/components/ui/misc";
import { listAuditEvents } from "@/lib/audit/log";
import { requireOrg } from "@/lib/authz/guards";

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
            <AuditEventsTable events={events} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
