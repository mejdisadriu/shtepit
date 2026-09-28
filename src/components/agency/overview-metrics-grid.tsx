"use client";

import { OverviewStatLinkCard } from "@/components/agency/overview-stat-link-card";
import { useAppLocale } from "@/components/marketplace/marketplace-locale-provider";

export function OverviewMetricsGrid({
  orgSlug,
  memberCount,
  pendingInvitations,
  dealStats,
  showDealStats,
  plannedCount,
}: {
  orgSlug: string;
  memberCount: number;
  pendingInvitations: number;
  dealStats: { closedCount: number; commissionTotal: string } | null;
  showDealStats: boolean;
  plannedCount: number;
}) {
  const { app: t } = useAppLocale();

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <OverviewStatLinkCard
        href={`/${orgSlug}/overview/members`}
        label={t.overview.membersLabel}
        value={memberCount}
        tapHint={t.overview.tapForAudit}
      />
      <OverviewStatLinkCard
        label={t.overview.pendingInvitations}
        value={pendingInvitations}
      />
      {showDealStats && dealStats ? (
        <>
          <OverviewStatLinkCard
            href={`/${orgSlug}/overview/deals`}
            label={t.overview.dealsClosedMonth}
            value={dealStats.closedCount}
            tapHint={t.overview.tapForAudit}
          />
          <OverviewStatLinkCard
            label={t.overview.commissionMonth}
            value={dealStats.commissionTotal}
          />
        </>
      ) : (
        <OverviewStatLinkCard
          label={t.overview.modulesPlanned}
          value={plannedCount}
        />
      )}
    </div>
  );
}
