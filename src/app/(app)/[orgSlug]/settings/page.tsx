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
import { RenameOrganizationForm } from "./rename-form";
import { getMarketplaceSettings } from "@/lib/marketplace/settings";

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

  return (
    <div className="space-y-8">
      <PageHeader
        title="Settings"
        description="Details about this organization and how it is identified."
      />

      <Card>
        <CardHeader>
          <CardTitle>Marketplace</CardTitle>
          <CardDescription>
            Public storefront at{" "}
            <Link href="/marketplace" className="text-brand hover:underline">
              /marketplace
            </Link>
            . Required for saved-search alert emails and public listing pages.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-[13px] text-muted-foreground">
            Status:{" "}
            <span className="font-medium text-foreground">
              {marketplaceSettings.enabled ? "Publishing enabled" : "Opted out (disabled)"}
            </span>
          </p>
          <Link
            href={`/${orgSlug}/settings/marketplace`}
            className="inline-flex text-[13px] font-medium text-brand hover:underline"
          >
            Configure marketplace →
          </Link>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>General</CardTitle>
          <CardDescription>
            {mayUpdate
              ? "Changes are recorded in the audit log."
              : `Your role (${ROLE_LABELS[context.role]}) can view these settings but not change them.`}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {mayUpdate ? (
            <RenameOrganizationForm
              orgSlug={orgSlug}
              currentName={context.organization.name}
            />
          ) : (
            <dl className="space-y-3 text-[13px]">
              <div>
                <dt className="text-muted-foreground">Name</dt>
                <dd className="text-foreground">{context.organization.name}</dd>
              </div>
            </dl>
          )}

          <dl className="grid gap-3 border-t border-border pt-5 text-[13px] sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">URL identifier</dt>
              <dd className="font-mono text-foreground">
                /{context.organization.slug}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Your role</dt>
              <dd className="text-foreground">{ROLE_LABELS[context.role]}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Your notifications</CardTitle>
          <CardDescription>
            WhatsApp alerts for marketplace inquiries, deal updates, and task reminders — opt-in
            only.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link
            href={`/${orgSlug}/settings/notifications`}
            className="inline-flex text-[13px] font-medium text-brand hover:underline"
          >
            Configure notification preferences →
          </Link>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Not available yet</CardTitle>
          <CardDescription>
            These settings arrive with the features they configure.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Alert tone="info">
            Branding, billing, integrations, and custom domains are not implemented in the
            foundation release. They are absent rather than disabled, so nothing here implies a
            setting that does not exist.
          </Alert>
        </CardContent>
      </Card>
    </div>
  );
}

