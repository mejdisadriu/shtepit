import { CreatePropertyForm } from "./create-property-form";
import { PageHeader } from "@/components/ui/misc";
import { canCreateProperty } from "@/lib/properties/authorization";
import { requireOrg } from "@/lib/authz/guards";
import { notFound } from "next/navigation";

export default async function NewPropertyPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  const context = await requireOrg(orgSlug, "property:create");
  if (!canCreateProperty(context.role)) notFound();

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6">
      <PageHeader
        title="Add property"
        description="Capture the listing details first. Photos and documents upload from the property page once storage is configured."
      />
      <CreatePropertyForm orgSlug={orgSlug} />
    </div>
  );
}
