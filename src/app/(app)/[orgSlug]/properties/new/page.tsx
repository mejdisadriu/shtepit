import { CreatePropertyForm } from "./create-property-form";
import { requireOrg } from "@/lib/authz/guards";
import { canCreateProperty } from "@/lib/properties/authorization";
import { isStorageReady } from "@/lib/storage";
import { notFound } from "next/navigation";

export default async function NewPropertyPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  const context = await requireOrg(orgSlug, "property:create");
  if (!canCreateProperty(context.role)) notFound();

  return <CreatePropertyForm orgSlug={orgSlug} storageReady={isStorageReady()} />;
}
