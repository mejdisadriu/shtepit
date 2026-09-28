import type { Metadata } from "next";

import { requireOrg } from "@/lib/authz/guards";
import { can } from "@/lib/authz/permissions";
import { getMarketplaceSettings } from "@/lib/marketplace/settings";
import { getOrganizationNameChangedAt } from "@/lib/organizations/name-changed-at";

import { SettingsHub } from "./settings-hub";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  const context = await requireOrg(orgSlug, "organization:read");
  const mayUpdate = can(context.role, "organization:update");
  const marketplaceSettings = await getMarketplaceSettings(context.organization.id);
  const nameChangedAt = await getOrganizationNameChangedAt(context.organization.id);

  return (
    <SettingsHub
      orgSlug={orgSlug}
      orgName={context.organization.name}
      orgSlugId={context.organization.slug}
      role={context.role}
      mayUpdate={mayUpdate}
      marketplaceEnabled={marketplaceSettings.enabled}
      nameChangedAt={nameChangedAt?.toISOString() ?? null}
    />
  );
}
