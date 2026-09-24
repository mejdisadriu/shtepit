import Link from "next/link";

import {
  PerformancePeriodToolbar,
  TeamPerformanceTable,
} from "@/components/performance/performance-views";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/misc";
import { requireOrg } from "@/lib/authz/guards";
import { canReadTeamPerformance } from "@/lib/performance/authorization";
import { parsePerformanceQuery } from "@/lib/performance/period";
import { getTeamPerformance } from "@/lib/performance/queries";
import { ForbiddenError } from "@/lib/errors";

export default async function TeamPerformancePage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { orgSlug } = await params;
  const context = await requireOrg(orgSlug);

  if (!canReadTeamPerformance(context.role)) {
    throw new ForbiddenError("Team performance is available to managers and above.");
  }

  const query = parsePerformanceQuery(await searchParams);
  const { range, rows } = await getTeamPerformance(context.organization.id, query);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-8 sm:px-6">
      <PageHeader
        title="Team performance"
        description="Side-by-side metrics for everyone in the organization. Data comes from existing properties, clients, and deals — nothing is tracked twice."
        actions={
          <Button asChild variant="secondary" size="sm">
            <Link href={`/${orgSlug}/performance`}>My performance</Link>
          </Button>
        }
      />

      <PerformancePeriodToolbar
        orgSlug={orgSlug}
        basePath="performance/team"
        query={query}
        range={range}
      />

      <TeamPerformanceTable orgSlug={orgSlug} query={query} rows={rows} />
    </div>
  );
}
