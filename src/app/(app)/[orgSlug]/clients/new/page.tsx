import { CreateClientForm } from "./create-client-form";
import { PageHeader } from "@/components/ui/misc";
import { canAssignClients, canCreateClient } from "@/lib/crm/authorization";
import { requireOrg } from "@/lib/authz/guards";
import { listMembers } from "@/lib/organizations/queries";
import { notFound } from "next/navigation";

export default async function NewClientPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  const context = await requireOrg(orgSlug, "client:create");
  if (!canCreateClient(context.role)) notFound();

  const members = await listMembers(context.organization.id);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6">
      <PageHeader
        title="Add client"
        description="Capture who they are and what they need. Nothing is fabricated — every field is stored only when you enter it."
      />
      <CreateClientForm
        orgSlug={orgSlug}
        members={members.map((m) => ({ userId: m.userId, name: m.name }))}
        canAssign={canAssignClients(context.role)}
      />
    </div>
  );
}
