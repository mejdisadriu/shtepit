import { ScrollText, Users } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/feedback";
import { PageHeader } from "@/components/ui/misc";
import { listAuditEvents } from "@/lib/audit/log";
import { requireOrg } from "@/lib/authz/guards";
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/lib/authz/roles";
import { getDealStatsForCurrentMonth } from "@/lib/deals/queries/deals";
import { canReadDeals } from "@/lib/deals/authorization";
import { NAV_GROUPS } from "@/lib/config/navigation";
import {
  countMembers,
  countPendingInvitations,
} from "@/lib/organizations/queries";
import { formatDateTime } from "@/lib/utils";

export default async function OverviewPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  const context = await requireOrg(orgSlug);

  const [members, pendingInvitations, auditEvents, dealStats] = await Promise.all([
    countMembers(context.organization.id),
    countPendingInvitations(context.organization.id),
    listAuditEvents(context.organization.id, 6),
    canReadDeals(context.role)
      ? getDealStatsForCurrentMonth(context.organization.id)
      : Promise.resolve(null),
  ]);

  const plannedCount = NAV_GROUPS.flatMap((group) => group.items).filter(
    (item) => item.status === "planned",
  ).length;

  return (
    <div className="space-y-8">
      <PageHeader
        title={context.organization.name}
        description={`You are signed in as ${ROLE_LABELS[context.role]}. ${ROLE_DESCRIPTIONS[context.role]}`}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Members" value={members} />
        <Stat label="Pending invitations" value={pendingInvitations} />
        {dealStats ? (
          <>
            <Stat label="Deals closed this month" value={dealStats.closedCount} />
            <Stat
              label="Commission this month"
              value={0}
              valueLabel={`${dealStats.commissionTotal} (mixed currencies, no FX)`}
            />
          </>
        ) : (
          <Stat label="Modules in development" value={plannedCount} />
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent activity</CardTitle>
          <CardDescription>
            Every change to this organization is recorded here.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {auditEvents.length === 0 ? (
            <EmptyState
              icon={ScrollText}
              title="No activity yet"
              description="Changes to members, roles, and settings will appear here as they happen."
            />
          ) : (
            <ul className="divide-y divide-border">
              {auditEvents.map((event) => (
                <li
                  key={event.id}
                  className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[13px] text-foreground">
                      {event.action}
                    </p>
                    <p className="truncate text-[12px] text-muted-foreground">
                      {event.actorName ?? event.actorEmail ?? "System"}
                    </p>
                  </div>
                  <time className="shrink-0 text-[12px] text-muted-foreground">
                    {formatDateTime(event.createdAt)}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>What is built so far</CardTitle>
          <CardDescription>
            This is the foundation release. Modules marked below are not
            implemented yet — they are listed so the shape of the product is
            clear, not to suggest they work.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.key}>
              <p className="mb-2 text-[10px] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
                {group.label}
              </p>
              <ul className="flex flex-wrap gap-1.5">
                {group.items.map((item) => (
                  <li key={item.key}>
                    <Badge tone={item.status === "available" ? "success" : "outline"}>
                      {item.label}
                      <span className="opacity-70">
                        {item.status === "available" ? "· live" : "· planned"}
                      </span>
                    </Badge>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Your organization</CardTitle>
          <CardDescription>
            Manage who has access and review what has changed.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button asChild variant="secondary" size="sm">
            <Link href={`/${orgSlug}/settings/members`}>
              <Users aria-hidden />
              Members
            </Link>
          </Button>
          <Button asChild variant="secondary" size="sm">
            <Link href={`/${orgSlug}/settings/audit`}>
              <ScrollText aria-hidden />
              Audit log
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

function Stat({
  label,
  value,
  valueLabel,
}: {
  label: string;
  value: number;
  valueLabel?: string;
}) {
  return (
    <Card>
      <CardContent className="pt-5">
        <p className="text-[11px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
          {label}
        </p>
        <p className="mt-1.5 text-2xl font-semibold tracking-[-0.02em] tabular-nums">
          {valueLabel ?? value}
        </p>
      </CardContent>
    </Card>
  );
}
