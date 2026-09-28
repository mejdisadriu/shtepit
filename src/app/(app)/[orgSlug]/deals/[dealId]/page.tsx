import { notFound } from "next/navigation";

import { DealDetailPanel } from "./deal-detail-panel";
import {
  canCloseDeal,
  canDeleteDeal,
  canUpdateDeal,
} from "@/lib/deals/authorization";
import {
  getDealById,
  listActivitiesForDeal,
  listDocumentsForDeal,
} from "@/lib/deals/queries/deals";
import { getNotaryAppointmentByDealId } from "@/lib/notary/queries";
import { listCommissionSplitsForDeal } from "@/lib/agency/commission-splits";
import { listMembers } from "@/lib/organizations/queries";
import { requireOrg } from "@/lib/authz/guards";

export default async function DealDetailPage({
  params,
}: {
  params: Promise<{ orgSlug: string; dealId: string }>;
}) {
  const { orgSlug, dealId } = await params;
  const context = await requireOrg(orgSlug, "deal:read");

  const deal = await getDealById(context.organization.id, dealId);
  if (!deal) notFound();

  const [activities, documents, appointment, splits, members] = await Promise.all([
    listActivitiesForDeal(context.organization.id, dealId),
    listDocumentsForDeal(context.organization.id, dealId),
    getNotaryAppointmentByDealId(context.organization.id, dealId),
    listCommissionSplitsForDeal(context.organization.id, dealId),
    listMembers(context.organization.id),
  ]);

  const access = { assignedAgentId: deal.assignedAgentId, status: deal.status };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <DealDetailPanel
        orgSlug={orgSlug}
        deal={deal}
        appointment={appointment}
        activities={activities}
        documents={documents}
        commissionSplits={splits}
        members={members.map((m) => ({ userId: m.userId, name: m.name }))}
        canEdit={canUpdateDeal(context.role, context.user.id, access)}
        canClose={canCloseDeal(context.role)}
        canDelete={canDeleteDeal(context.role)}
      />
    </div>
  );
}
