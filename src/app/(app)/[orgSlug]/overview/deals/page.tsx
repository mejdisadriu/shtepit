import type { Metadata } from "next";
import Link from "next/link";

import { AuditEventsTable } from "@/components/audit/audit-events-table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/feedback";
import { PageHeader, Table, Td, Th, Thead, Tr } from "@/components/ui/misc";
import { listAuditEventsByActionPrefix } from "@/lib/audit/log";
import { requireOrg } from "@/lib/authz/guards";
import { can } from "@/lib/authz/permissions";
import { canReadDeals } from "@/lib/deals/authorization";
import { listClosedDealsThisMonth } from "@/lib/deals/queries/deals";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Deals closed & audit" };

export default async function OverviewDealsPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  const context = await requireOrg(orgSlug);
  if (!canReadDeals(context.role)) notFound();

  const canReadAudit = can(context.role, "audit_log:read");

  const [closedDeals, auditEvents] = await Promise.all([
    listClosedDealsThisMonth(context.organization.id),
    canReadAudit
      ? listAuditEventsByActionPrefix(context.organization.id, "deal.", 200)
      : Promise.resolve([]),
  ]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Deals closed this month"
        description="Each closed transaction and who recorded the close, plus the full deal audit trail."
        actions={
          <Button asChild variant="secondary" size="sm">
            <Link href={`/${orgSlug}/deals?status=closed`}>Open deals pipeline</Link>
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Closed in {new Date().toLocaleString("en", { month: "long", year: "numeric" })}</CardTitle>
          <CardDescription>Property, client, close date, commission, and who closed the deal.</CardDescription>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          {closedDeals.length === 0 ? (
            <div className="px-5 pb-5">
              <EmptyState
                title="No closed deals this month"
                description="When a deal is marked Closed, it will show up here."
              />
            </div>
          ) : (
            <Table>
              <Thead>
                <tr>
                  <Th>Property</Th>
                  <Th>Client</Th>
                  <Th>Closed by</Th>
                  <Th>Close date</Th>
                  <Th>Commission</Th>
                </tr>
              </Thead>
              <tbody>
                {closedDeals.map((d) => (
                  <Tr key={d.id}>
                    <Td>
                      <Link
                        href={`/${orgSlug}/deals/${d.id}`}
                        className="font-semibold text-brand hover:underline"
                      >
                        {d.propertyTitle}
                      </Link>
                    </Td>
                    <Td className="text-muted-foreground">{d.clientName}</Td>
                    <Td className="font-medium text-foreground">{d.closedByName ?? "—"}</Td>
                    <Td className="whitespace-nowrap text-muted-foreground">
                      {d.actualCloseDate ?? "—"}
                    </Td>
                    <Td className="tabular-nums text-foreground">
                      {d.commissionAmount ? `${d.commissionAmount} ${d.currency}` : "—"}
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
          <CardTitle>Deal audit log</CardTitle>
          <CardDescription>
            Creates, updates, and closes — who did it and when (up to 200 entries).
          </CardDescription>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          {!canReadAudit ? (
            <div className="px-5 pb-5 text-[13px] text-muted-foreground">
              Your role cannot view the full audit log. Ask an owner or admin.
            </div>
          ) : auditEvents.length === 0 ? (
            <div className="px-5 pb-5">
              <EmptyState title="No deal events yet" description="Deal activity will be recorded here." />
            </div>
          ) : (
            <AuditEventsTable events={auditEvents} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
