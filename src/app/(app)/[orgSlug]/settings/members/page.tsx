import Link from "next/link";
import type { Metadata } from "next";
import { Users } from "lucide-react";

import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, EmptyState } from "@/components/ui/feedback";
import { PageHeader, Table, Td, Th, Thead, Tr } from "@/components/ui/misc";
import { requireOrg } from "@/lib/authz/guards";
import { can } from "@/lib/authz/permissions";
import { canReadTeamPerformance } from "@/lib/performance/authorization";
import { ROLE_DESCRIPTIONS, ROLE_LABELS, ROLES } from "@/lib/authz/roles";
import { listMembers } from "@/lib/organizations/queries";
import { formatDate } from "@/lib/utils";
import { performanceQueryString } from "@/lib/performance/period";

export const metadata: Metadata = { title: "Members" };

export default async function MembersPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  const context = await requireOrg(orgSlug, "member:read");
  const members = await listMembers(context.organization.id);
  const mayInvite = can(context.role, "member:invite");
  const showPerformanceLinks = canReadTeamPerformance(context.role);
  const showOwnPerformance = can(context.role, "performance:read_own");

  return (
    <div className="space-y-8">
      <PageHeader
        title="Members"
        description="Everyone with access to this organization, and what their role permits."
      />

      <Card>
        <CardHeader>
          <CardTitle>People</CardTitle>
          <CardDescription>
            {members.length} {members.length === 1 ? "member" : "members"}
          </CardDescription>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          {members.length === 0 ? (
            <div className="px-5 pb-5">
              <EmptyState
                icon={Users}
                title="No members"
                description="This should not happen — an organization always has at least its owner."
              />
            </div>
          ) : (
            <Table>
              <Thead>
                <tr>
                  <Th>Person</Th>
                  <Th>Role</Th>
                  <Th>Joined</Th>
                  {showPerformanceLinks || showOwnPerformance ? <Th>Performance</Th> : null}
                </tr>
              </Thead>
              <tbody>
                {members.map((member) => (
                  <Tr key={member.membershipId}>
                    <Td>
                      <div className="flex items-center gap-3">
                        <Avatar name={member.name || member.email} src={member.image} />
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-medium text-foreground">
                            {member.name || "Unnamed"}
                            {member.userId === context.user.id ? (
                              <span className="ml-1.5 text-[11px] font-normal text-muted-foreground">
                                you
                              </span>
                            ) : null}
                          </p>
                          <p className="truncate text-[12px] text-muted-foreground">
                            {member.email}
                          </p>
                        </div>
                      </div>
                    </Td>
                    <Td>
                      <Badge tone={member.role === "owner" ? "brand" : "neutral"}>
                        {ROLE_LABELS[member.role]}
                      </Badge>
                    </Td>
                    <Td className="text-[13px] text-muted-foreground">
                      {formatDate(member.joinedAt)}
                    </Td>
                    {showPerformanceLinks || showOwnPerformance ? (
                      <Td>
                        {showPerformanceLinks ? (
                          <Button asChild variant="ghost" size="sm">
                            <Link
                              href={`/${orgSlug}/performance/agents/${member.userId}${performanceQueryString({})}`}
                            >
                              View stats
                            </Link>
                          </Button>
                        ) : member.userId === context.user.id ? (
                          <Button asChild variant="ghost" size="sm">
                            <Link href={`/${orgSlug}/performance`}>View stats</Link>
                          </Button>
                        ) : (
                          "—"
                        )}
                      </Td>
                    ) : null}
                  </Tr>
                ))}
              </tbody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Inviting people</CardTitle>
        </CardHeader>
        <CardContent>
          <Alert tone="info">
            Invitations, role changes, and removal are not implemented in the
            foundation release. The permissions and database structures behind
            them exist and are enforced —{" "}
            {mayInvite
              ? "your role would be allowed to invite"
              : `your role (${ROLE_LABELS[context.role]}) would not be allowed to invite`}{" "}
            — but no interface is wired up yet, so there is no button here that
            would do nothing.
          </Alert>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>What each role can do</CardTitle>
          <CardDescription>
            Roles are enforced on the server for every request.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="space-y-3">
            {ROLES.map((role) => (
              <div key={role} className="flex flex-col gap-1 sm:flex-row sm:gap-4">
                <dt className="w-24 shrink-0">
                  <Badge tone={role === context.role ? "brand" : "outline"}>
                    {ROLE_LABELS[role]}
                  </Badge>
                </dt>
                <dd className="text-[13px] leading-relaxed text-muted-foreground">
                  {ROLE_DESCRIPTIONS[role]}
                </dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
