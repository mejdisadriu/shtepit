import { MatchList } from "@/components/matching/match-card";
import { PageHeader } from "@/components/ui/misc";
import { requireOrg } from "@/lib/authz/guards";
import { MATCH_ALGORITHM_VERSION } from "@/lib/matching/engine";
import { countMatches, listTopMatches } from "@/lib/matching/queries";

export default async function MatchingDashboardPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  const context = await requireOrg(orgSlug, "client:read");

  const [matches, total] = await Promise.all([
    listTopMatches(context.organization.id, 50),
    countMatches(context.organization.id),
  ]);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
      <PageHeader
        title="Matching"
        description="Deterministic pairings between active clients and listings. Scores explain what fits and what is unknown."
      />
      <p className="mb-6 text-[13px] text-muted-foreground">
        Algorithm {MATCH_ALGORITHM_VERSION} · {total} stored match{total === 1 ? "" : "es"}. Scoring
        is documented in <code className="text-[12px]">docs/matching/scoring.md</code>.
      </p>
      <MatchList orgSlug={orgSlug} items={matches} focus="both" />
    </div>
  );
}
