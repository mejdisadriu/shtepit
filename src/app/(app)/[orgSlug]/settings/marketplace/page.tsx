import type { Metadata } from "next";
import Link from "next/link";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert } from "@/components/ui/feedback";
import { PageHeader } from "@/components/ui/misc";
import { requireOrg } from "@/lib/authz/guards";
import { can } from "@/lib/authz/permissions";
import { ROLE_LABELS } from "@/lib/authz/roles";
import { getMarketplaceSettings } from "@/lib/marketplace/settings";

import { MarketplaceSettingsForm } from "../marketplace-settings-form";

export const metadata: Metadata = { title: "Marketplace settings" };

export default async function MarketplaceSettingsPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  const context = await requireOrg(orgSlug, "organization:read");
  const mayUpdate = can(context.role, "organization:update");
  const settings = await getMarketplaceSettings(context.organization.id);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Marketplace"
        description="Control whether this agency’s listings appear on the public storefront and how buyers can contact you."
      />

      {!settings.enabled ? (
        <Alert tone="info">
          Your agency is currently <strong>opted out</strong> of the public marketplace. Saved-search
          alert emails only fire for listings that are active, marked visible on the property,{" "}
          <em>and</em> published here. Turn on{" "}
          <span className="font-medium">Publish on public marketplace</span> below to test alerts end
          to end.
        </Alert>
      ) : null}

      {!mayUpdate ? (
        <Alert tone="info">
          Your role ({ROLE_LABELS[context.role]}) can view marketplace settings but not change them.
          Ask an owner or admin to enable publishing.
        </Alert>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Public storefront</CardTitle>
          <CardDescription>
            When enabled, active listings marked visible appear at{" "}
            <Link href="/marketplace" className="text-brand hover:underline">
              /marketplace
            </Link>
            . Per-property visibility is still controlled on each listing.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <MarketplaceSettingsForm
            orgSlug={orgSlug}
            settings={settings}
            mayUpdate={mayUpdate}
          />
        </CardContent>
      </Card>

      <p className="text-[12px] text-muted-foreground">
        <Link href={`/${orgSlug}/settings`} className="text-brand hover:underline">
          ← All organization settings
        </Link>
      </p>
    </div>
  );
}
