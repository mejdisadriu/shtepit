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
import { ROLE_LABELS, ROLE_RANK, type Role } from "@/lib/authz/roles";
import { getUserNotificationSettings } from "@/lib/notifications/user-settings";
import { integrationStatus } from "@/lib/config/integrations";

import { NotificationSettingsForm } from "./notification-settings-form";

export const metadata: Metadata = { title: "Notification settings" };

function canEditNotificationSettings(role: Role): boolean {
  return ROLE_RANK[role] >= ROLE_RANK.agent;
}

export default async function NotificationSettingsPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  const context = await requireOrg(orgSlug, "organization:read");
  const settings = await getUserNotificationSettings(context.user.id);
  const canEdit = canEditNotificationSettings(context.role);
  const whatsappStatus = integrationStatus("whatsapp");

  return (
    <div className="space-y-8">
      <PageHeader
        title="Notifications"
        description="Choose how NEXA reaches you outside the app. WhatsApp is optional and never enabled without your consent."
      />

      {!canEdit ? (
        <Alert tone="info">
          Your role ({ROLE_LABELS[context.role]}) has read-only access here. WhatsApp alerts target
          field agents and managers who opt in.
        </Alert>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>WhatsApp</CardTitle>
          <CardDescription>
            Outbound alerts only — marketplace inquiries, deal status changes, and task reminders.
            Two-way client chat is not part of this release.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <NotificationSettingsForm
            orgSlug={orgSlug}
            settings={settings}
            canEdit={canEdit}
            whatsappConfigured={whatsappStatus.configured}
            whatsappMissing={whatsappStatus.missing}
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
