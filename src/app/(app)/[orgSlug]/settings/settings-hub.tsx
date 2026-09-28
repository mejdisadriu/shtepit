"use client";

import {
  Bell,
  Globe,
  Languages,
  ScrollText,
  Store,
  Users,
  UserCog,
  Sparkles,
} from "lucide-react";

import { ShtepitLanguageSwitcher } from "@/components/shell/shtepit-language-switcher";
import { useAppLocale } from "@/components/marketplace/marketplace-locale-provider";
import { formatAppMessage } from "@/lib/i18n/app-messages";
import { organizationNameRenameEligibility } from "@/lib/organizations/rename-policy";
import type { Role } from "@/lib/authz/roles";

import { RenameOrganizationForm } from "./rename-form";
import { SettingsGroup, SettingsInset, SettingsRow } from "./settings-rows";

type SettingsHubProps = {
  orgSlug: string;
  orgName: string;
  orgSlugId: string;
  role: Role;
  mayUpdate: boolean;
  marketplaceEnabled: boolean;
  nameChangedAt: string | null;
};

export function SettingsHub({
  orgSlug,
  orgName,
  orgSlugId,
  role,
  mayUpdate,
  marketplaceEnabled,
  nameChangedAt,
}: SettingsHubProps) {
  const { app: t } = useAppLocale();
  const changedAt = nameChangedAt ? new Date(nameChangedAt) : null;
  const renameEligibility = organizationNameRenameEligibility(changedAt);
  const lockDateLabel =
    renameEligibility.nextEligibleAt &&
    renameEligibility.nextEligibleAt.toLocaleDateString(undefined, {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  return (
    <div className="space-y-8">
      <header className="space-y-1 px-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t.settings.title}</h1>
        <p className="text-[15px] text-muted-foreground">{t.settings.subtitle}</p>
      </header>

      <SettingsGroup title={t.settings.languageSection}>
        <SettingsInset>
          <div className="flex items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-brand-subtle text-brand">
              <Languages className="size-[18px]" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-medium text-foreground">{t.settings.languageSection}</p>
              <p className="text-[13px] text-muted-foreground">{t.settings.languageHint}</p>
            </div>
            <ShtepitLanguageSwitcher className="shrink-0" />
          </div>
        </SettingsInset>
      </SettingsGroup>

      <SettingsGroup title={t.settings.orgSection}>
        {mayUpdate ? (
          <SettingsInset>
            <RenameOrganizationForm
              orgSlug={orgSlug}
              currentName={orgName}
              renameLocked={!renameEligibility.allowed}
              lockMessage={
                lockDateLabel
                  ? formatAppMessage(t.settings.orgNameLocked, { date: lockDateLabel })
                  : undefined
              }
            />
          </SettingsInset>
        ) : (
          <SettingsRow
            icon={UserCog}
            title={t.settings.orgName}
            subtitle={orgName}
            disabled
          />
        )}
        <SettingsRow
          icon={Globe}
          title={t.settings.orgSlug}
          subtitle={`/${orgSlugId}`}
          disabled
        />
        <SettingsRow
          icon={Users}
          title={t.settings.yourRole}
          subtitle={t.roles[role]}
          disabled
        />
        <SettingsRow
          href={`/${orgSlug}/settings/audit`}
          icon={ScrollText}
          title={t.settings.auditLink}
        />
      </SettingsGroup>

      <SettingsGroup title={t.settings.marketplaceSection}>
        <SettingsRow
          href={`/${orgSlug}/settings/marketplace`}
          icon={Store}
          title={t.settings.marketplaceConfigLink}
          subtitle={
            marketplaceEnabled ? t.settings.marketplaceOn : t.settings.marketplaceOff
          }
        />
      </SettingsGroup>

      {mayUpdate ? (
        <SettingsGroup title={t.settings.teamSection}>
          <SettingsRow
            href={`/${orgSlug}/settings/team`}
            icon={Users}
            title={t.settings.teamLink}
            subtitle={t.settings.teamHint}
          />
          <SettingsRow
            href={`/${orgSlug}/settings/lead-routing`}
            icon={Sparkles}
            title={t.settings.leadRoutingLink}
            subtitle={t.settings.teamHint}
          />
          <SettingsRow
            href={`/${orgSlug}/settings/members`}
            icon={UserCog}
            title={t.settings.membersLink}
          />
        </SettingsGroup>
      ) : null}

      <SettingsGroup title={t.settings.notifySection}>
        <SettingsRow
          href={`/${orgSlug}/settings/notifications`}
          icon={Bell}
          title={t.settings.notifyLink}
          subtitle={t.settings.notifyHint}
        />
      </SettingsGroup>

      <SettingsGroup title={t.settings.comingSection}>
        <SettingsRow
          icon={Globe}
          title={t.settings.comingSection}
          subtitle={t.settings.comingHint}
          disabled
        />
      </SettingsGroup>
    </div>
  );
}
