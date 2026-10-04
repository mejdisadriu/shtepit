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
    <div className="overview-stat-grid">
      <OverviewStatLinkCard
        href={`/${orgSlug}/overview/members`}
        label={t.overview.membersLabel}
        value={memberCount}
        detail={t.overview.membersDetail}
      />
      <OverviewStatLinkCard
        label={t.overview.pendingInvitations}
        value={pendingInvitations}
        detail={t.overview.pendingDetail}
      />
      {showDealStats && dealStats ? (
        <>
          <OverviewStatLinkCard
            href={`/${orgSlug}/overview/deals`}
            label={t.overview.dealsClosedMonth}
            value={dealStats.closedCount}
            detail={t.overview.dealsDetail}
          />
          <OverviewStatLinkCard
            label={t.overview.commissionMonth}
            value={dealStats.commissionTotal}
            detail={t.overview.commissionDetail}
          />
        </>
      ) : (
        <OverviewStatLinkCard
          label={t.overview.modulesPlanned}
          value={plannedCount}
          detail={t.overview.modulesDetail}
        />
      )}
    </div>
  );
}
