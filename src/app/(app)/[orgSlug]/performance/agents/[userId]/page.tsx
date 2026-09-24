import Link from "next/link";
import { notFound } from "next/navigation";

import { AgentPerformanceCards, PerformancePeriodToolbar } from "@/components/performance/performance-views";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/misc";
import { requireOrg } from "@/lib/authz/guards";
import { canViewAgentPerformance } from "@/lib/performance/authorization";
import { parsePerformanceQuery, resolvePerformanceRange } from "@/lib/performance/period";
import { getAgentPerformanceMetrics } from "@/lib/performance/queries";
import { listMembers } from "@/lib/organizations/queries";
import { ForbiddenError } from "@/lib/errors";

export default async function AgentPerformancePage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string; userId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { orgSlug, userId } = await params;
  const context = await requireOrg(orgSlug);

  if (!canViewAgentPerformance(context.role, context.user.id, userId)) {
    throw new ForbiddenError("You cannot view this person's performance.");
  }

  const members = await listMembers(context.organization.id);
  const member = members.find((m) => m.userId === userId);
  if (!member) notFound();

  const query = parsePerformanceQuery(await searchParams);
  const range = resolvePerformanceRange(query);
  const metrics = await getAgentPerformanceMetrics(context.organization.id, userId, range);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-8 sm:px-6">
      <PageHeader
        title={member.name || member.email}
        description={`Performance for ${member.role} · ${range.label}`}
        actions={
          context.user.id !== userId ? (
            <Button asChild variant="secondary" size="sm">
              <Link href={`/${orgSlug}/performance/team`}>Back to team</Link>
            </Button>
          ) : (
            <Button asChild variant="secondary" size="sm">
              <Link href={`/${orgSlug}/performance`}>My performance</Link>
            </Button>
          )
        }
      />

      <PerformancePeriodToolbar
        orgSlug={orgSlug}
        basePath={`performance/agents/${userId}`}
        query={query}
        range={range}
      />

      <AgentPerformanceCards title={member.name || "Agent"} metrics={metrics} />
    </div>
  );
}
