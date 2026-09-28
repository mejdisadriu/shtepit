import Link from "next/link";
import { redirect } from "next/navigation";

import { FunnelMetricsPanel } from "@/components/agency/funnel-metrics-panel";
import {
  AgentPerformanceCards,
  PerformancePeriodToolbar,
} from "@/components/performance/performance-views";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/misc";
import { requireOrg } from "@/lib/authz/guards";
import {
  canReadOwnPerformance,
  canReadTeamPerformance,
} from "@/lib/performance/authorization";
import { parsePerformanceQuery, resolvePerformanceRange } from "@/lib/performance/period";
import { getAgentPerformanceMetrics } from "@/lib/performance/queries";
import { getPipelineFunnelMetrics } from "@/lib/agency/funnel-metrics";

export default async function MyPerformancePage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { orgSlug } = await params;
  const context = await requireOrg(orgSlug);

  if (!canReadOwnPerformance(context.role)) {
    redirect(`/${orgSlug}`);
  }

  const query = parsePerformanceQuery(await searchParams);
  const range = resolvePerformanceRange(query);
  const metrics = await getAgentPerformanceMetrics(
    context.organization.id,
    context.user.id,
    range,
  );
  const funnel = await getPipelineFunnelMetrics(
    context.organization.id,
    range,
    context.user.id,
  );

  const showTeamLink = canReadTeamPerformance(context.role);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-8 sm:px-6">
      <PageHeader
        title="My performance"
        description="Your registered listings, clients, and closed deals for the selected period."
        actions={
          showTeamLink ? (
            <Button asChild variant="secondary" size="sm">
              <Link href={`/${orgSlug}/performance/team`}>Team overview</Link>
            </Button>
          ) : null
        }
      />

      <PerformancePeriodToolbar
        orgSlug={orgSlug}
        basePath="performance"
        query={query}
        range={range}
      />

      <AgentPerformanceCards title={context.user.name ?? "You"} metrics={metrics} />

      <FunnelMetricsPanel metrics={funnel} />
    </div>
  );
}
