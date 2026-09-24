import { notFound, redirect } from "next/navigation";

import { CreateDealForm } from "./create-deal-form";
import { PageHeader } from "@/components/ui/misc";
import { canCreateDeal } from "@/lib/deals/authorization";
import { getClientById } from "@/lib/crm/queries/clients";
import { listProperties } from "@/lib/properties/queries/properties";
import { requireOrg } from "@/lib/authz/guards";
import { listMembers } from "@/lib/organizations/queries";

export default async function NewDealPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<{ clientId?: string; propertyId?: string }>;
}) {
  const { orgSlug } = await params;
  const { clientId, propertyId } = await searchParams;
  const context = await requireOrg(orgSlug, "deal:create");

  if (!canCreateDeal(context.role)) {
    redirect(`/${orgSlug}/deals`);
  }

  if (!clientId) {
    redirect(`/${orgSlug}/deals`);
  }

  const client = await getClientById(context.organization.id, clientId);
  if (!client) notFound();

  const [propertiesPage, members] = await Promise.all([
    listProperties(context.organization.id, {
      q: "",
      page: 1,
      pageSize: 100,
      sort: "updated_at",
      dir: "desc",
    }),
    listMembers(context.organization.id),
  ]);

  const properties = propertiesPage.items.filter(
    (p) => p.status !== "sold" && p.status !== "rented" && p.status !== "archived",
  );

  return (
    <div className="mx-auto w-full max-w-lg px-4 py-8 sm:px-6">
      <PageHeader title="Create deal" description="Link a client to a listing and track the transaction." />
      <CreateDealForm
        orgSlug={orgSlug}
        clientId={client.id}
        clientName={client.name}
        propertyId={propertyId}
        properties={properties.map((p) => ({
          id: p.id,
          title: p.title,
          transactionType: p.transactionType,
          price: p.price,
        }))}
        members={members.map((m) => ({ userId: m.userId, name: m.name }))}
        defaultAgentId={client.assignedAgentId ?? context.user.id}
      />
    </div>
  );
}
