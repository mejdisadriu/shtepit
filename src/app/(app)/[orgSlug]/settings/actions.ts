"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";

import { recordAuditEvent } from "@/lib/audit/log";
import { requireOrg } from "@/lib/authz/guards";
import { organizations } from "@/lib/db/schema";
import { withOrgContext } from "@/lib/db/tenant";
import { isAppError } from "@/lib/errors";
import { toFieldErrors, updateOrganizationSchema } from "@/lib/validation/auth";
import { marketplaceSettingsSchema, toFieldErrors as marketplaceFieldErrors } from "@/lib/validation/marketplace";
import { upsertMarketplaceSettings } from "@/lib/marketplace/settings";
import {
  saveUserNotificationSettings,
} from "@/lib/notifications/user-settings";
import {
  notificationSettingsSchema,
  toFieldErrors as notificationFieldErrors,
} from "@/lib/validation/notifications";
import { organizationNameRenameEligibility } from "@/lib/organizations/rename-policy";
import { getOrganizationNameChangedAt } from "@/lib/organizations/name-changed-at";
import { normalizeShtepitLocale } from "@/lib/i18n/shtepit-locale";
import { getAppMessages } from "@/lib/i18n/app-messages";
import { ROLE_RANK, type Role } from "@/lib/authz/roles";

import type { SettingsActionState } from "./action-state";

function checkboxEnabled(formData: FormData, name: string): boolean {
  return formData.getAll(name).some((v) => v === "on" || v === "true");
}

function canEditNotificationSettings(role: Role): boolean {
  return ROLE_RANK[role] >= ROLE_RANK.agent;
}

/**
 * Renames an organization.
 *
 * Authorization is re-checked here rather than trusted from the page that
 * rendered the form — a server action is a public endpoint.
 */
export async function renameOrganization(
  _previous: SettingsActionState,
  formData: FormData,
): Promise<SettingsActionState> {
  const slug = String(formData.get("orgSlug") ?? "");

  try {
    const context = await requireOrg(slug, "organization:update");

    const parsed = updateOrganizationSchema.safeParse({
      name: formData.get("name"),
    });

    if (!parsed.success) {
      return { status: "error", fieldErrors: toFieldErrors(parsed.error) };
    }

    if (parsed.data.name === context.organization.name) {
      return { status: "idle" };
    }

    const locale = normalizeShtepitLocale(String(formData.get("locale") ?? ""));
    const app = getAppMessages(locale);

    const nameChangedAt = await getOrganizationNameChangedAt(context.organization.id);
    const eligibility = organizationNameRenameEligibility(nameChangedAt);
    if (!eligibility.allowed) {
      return { status: "error", message: app.settings.renameCooldown };
    }

    const now = new Date();

    await withOrgContext(context.organization.id, async (tx) => {
      try {
        await tx
          .update(organizations)
          .set({ name: parsed.data.name, nameChangedAt: now })
          .where(eq(organizations.id, context.organization.id));
      } catch {
        await tx
          .update(organizations)
          .set({ name: parsed.data.name })
          .where(eq(organizations.id, context.organization.id));
      }
    });

    await recordAuditEvent({
      organizationId: context.organization.id,
      actorUserId: context.user.id,
      action: "organization.updated",
      resourceType: "organization",
      resourceId: context.organization.id,
      metadata: { from: context.organization.name, to: parsed.data.name },
    });

    revalidatePath(`/${slug}`, "layout");

    return { status: "success", message: app.settings.renameSuccess };
  } catch (error) {
    if (isAppError(error)) {
      return { status: "error", message: error.userMessage };
    }
    throw error;
  }
}

export async function saveMarketplaceSettings(
  _previous: SettingsActionState,
  formData: FormData,
): Promise<SettingsActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  console.log("========== NEXA_ALERT_TRACE saveMarketplaceSettings ENTER ==========", {
    slug,
    enabledFields: formData.getAll("enabled"),
  });

  try {
    const context = await requireOrg(slug, "organization:update");

    const parsed = marketplaceSettingsSchema.safeParse({
      enabled: checkboxEnabled(formData, "enabled"),
      publicContactEmail: formData.get("publicContactEmail"),
      publicContactPhone: formData.get("publicContactPhone"),
      showAgencyName: checkboxEnabled(formData, "showAgencyName"),
      showLogo: checkboxEnabled(formData, "showLogo"),
    });

    if (!parsed.success) {
      return { status: "error", fieldErrors: marketplaceFieldErrors(parsed.error) };
    }

    await upsertMarketplaceSettings(context.organization.id, parsed.data);
    revalidatePath("/marketplace");
    revalidatePath(`/${slug}/settings`);

    return {
      status: "success",
      message: parsed.data.enabled
        ? "Marketplace enabled for your agency."
        : "Marketplace settings saved.",
    };
  } catch (error) {
    if (isAppError(error)) {
      return { status: "error", message: error.userMessage };
    }
    throw error;
  }
}

export async function saveNotificationSettings(
  _previous: SettingsActionState,
  formData: FormData,
): Promise<SettingsActionState> {
  const slug = String(formData.get("orgSlug") ?? "");

  try {
    const context = await requireOrg(slug, "organization:read");
    if (!canEditNotificationSettings(context.role)) {
      return { status: "error", message: "Your role cannot change notification settings." };
    }

    const parsed = notificationSettingsSchema.safeParse({
      whatsappPhone: String(formData.get("whatsappPhone") ?? ""),
      whatsappConsent: checkboxEnabled(formData, "whatsappConsent"),
      marketplaceInquiry: checkboxEnabled(formData, "marketplaceInquiry"),
      dealStatusChange: checkboxEnabled(formData, "dealStatusChange"),
      taskReminder: checkboxEnabled(formData, "taskReminder"),
    });

    if (!parsed.success) {
      return { status: "error", fieldErrors: notificationFieldErrors(parsed.error) };
    }

    await saveUserNotificationSettings(context.user.id, {
      whatsappPhone: parsed.data.whatsappPhone?.trim() || null,
      whatsappConsent: parsed.data.whatsappConsent,
      preferences: {
        marketplace_inquiry: parsed.data.marketplaceInquiry,
        deal_status_change: parsed.data.dealStatusChange,
        task_reminder: parsed.data.taskReminder,
      },
    });

    revalidatePath(`/${slug}/settings/notifications`);

    return { status: "success", message: "Notification settings saved." };
  } catch (error) {
    if (isAppError(error)) {
      return { status: "error", message: error.userMessage };
    }
    throw error;
  }
}
