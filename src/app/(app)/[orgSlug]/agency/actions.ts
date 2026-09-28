"use server";

import { revalidatePath } from "next/cache";

import { requireOrg } from "@/lib/authz/guards";
import { can } from "@/lib/authz/permissions";
import { replaceCommissionSplits } from "@/lib/agency/commission-splits";
import { sendAgentReply, markConversationRead } from "@/lib/agency/inbox";
import { upsertLeadRoutingRule, type LeadRoutingStrategy } from "@/lib/agency/lead-routing";
import { createBuyerShortlist, createOwnerPortalLink } from "@/lib/agency/portals";
import { updateDocumentTemplate } from "@/lib/agency/document-templates";
import { isAppError } from "@/lib/errors";
import { withOrgContext } from "@/lib/db/tenant";

export type AgencyActionState = { status: "idle" | "success" | "error"; message?: string };

export async function saveLeadRoutingAction(formData: FormData): Promise<AgencyActionState> {
  const orgSlug = String(formData.get("orgSlug") ?? "");
  try {
    const ctx = await requireOrg(orgSlug, "organization:update");
    const enabled = formData.get("enabled") === "on";
    const strategy = String(formData.get("strategy") ?? "listing_agent") as LeadRoutingStrategy;
    const fallbackAgentId = String(formData.get("fallbackAgentId") ?? "").trim() || null;

    await withOrgContext(ctx.organization.id, (tx) =>
      upsertLeadRoutingRule(tx, ctx.organization.id, { enabled, strategy, fallbackAgentId }),
    );

    revalidatePath(`/${orgSlug}/settings/lead-routing`);
    return { status: "success", message: "Lead routing saved." };
  } catch (error) {
    return { status: "error", message: isAppError(error) ? error.message : "Could not save." };
  }
}

export async function replyConversationAction(formData: FormData): Promise<AgencyActionState> {
  const orgSlug = String(formData.get("orgSlug") ?? "");
  const conversationId = String(formData.get("conversationId") ?? "");
  const body = String(formData.get("body") ?? "");
  try {
    const ctx = await requireOrg(orgSlug, "client:update");
    await sendAgentReply(ctx.organization.id, conversationId, ctx.user.id, body);
    revalidatePath(`/${orgSlug}/conversations/${conversationId}`);
    return { status: "success", message: "Reply sent." };
  } catch (error) {
    return { status: "error", message: isAppError(error) ? error.message : "Could not send." };
  }
}

export async function markConversationReadAction(formData: FormData): Promise<void> {
  const orgSlug = String(formData.get("orgSlug") ?? "");
  const conversationId = String(formData.get("conversationId") ?? "");
  const ctx = await requireOrg(orgSlug, "client:read");
  await markConversationRead(ctx.organization.id, conversationId);
  revalidatePath(`/${orgSlug}/conversations/${conversationId}`);
}

export async function createOwnerPortalLinkAction(formData: FormData): Promise<
  AgencyActionState & { url?: string }
> {
  const orgSlug = String(formData.get("orgSlug") ?? "");
  const propertyId = String(formData.get("propertyId") ?? "");
  try {
    const ctx = await requireOrg(orgSlug, "property:update");
    const created = await createOwnerPortalLink(ctx, propertyId);
    revalidatePath(`/${orgSlug}/properties/${propertyId}`);
    return { status: "success", message: "Owner portal link created.", url: created.url };
  } catch (error) {
    return { status: "error", message: isAppError(error) ? error.message : "Could not create link." };
  }
}

export async function createBuyerShortlistAction(formData: FormData): Promise<
  AgencyActionState & { url?: string }
> {
  const orgSlug = String(formData.get("orgSlug") ?? "");
  const clientId = String(formData.get("clientId") ?? "");
  const title = String(formData.get("title") ?? "");
  const propertyIds = formData
    .getAll("propertyId")
    .map((v) => String(v))
    .filter(Boolean);
  try {
    const ctx = await requireOrg(orgSlug, "client:update");
    const created = await createBuyerShortlist(ctx, clientId, propertyIds, title);
    revalidatePath(`/${orgSlug}/clients/${clientId}`);
    return { status: "success", message: "Shortlist link created.", url: created.url };
  } catch (error) {
    return { status: "error", message: isAppError(error) ? error.message : "Could not create." };
  }
}

export async function saveCommissionSplitsAction(formData: FormData): Promise<AgencyActionState> {
  const orgSlug = String(formData.get("orgSlug") ?? "");
  const dealId = String(formData.get("dealId") ?? "");
  try {
    const ctx = await requireOrg(orgSlug, "deal:update");
    const raw = String(formData.get("splitsJson") ?? "[]");
    const rows = JSON.parse(raw) as {
      userId: string;
      roleLabel: string;
      splitPercent: number;
      splitAmount?: number | null;
    }[];
    await replaceCommissionSplits(ctx, dealId, rows);
    revalidatePath(`/${orgSlug}/deals/${dealId}`);
    return { status: "success", message: "Commission splits saved." };
  } catch (error) {
    return { status: "error", message: isAppError(error) ? error.message : "Could not save splits." };
  }
}

export async function saveDocumentTemplateAction(formData: FormData): Promise<AgencyActionState> {
  const orgSlug = String(formData.get("orgSlug") ?? "");
  const templateId = String(formData.get("templateId") ?? "");
  try {
    const ctx = await requireOrg(orgSlug, "organization:read");
    if (!can(ctx.role, "organization:update")) {
      return { status: "error", message: "Your role cannot edit templates." };
    }
    await updateDocumentTemplate(ctx, templateId, {
      title: String(formData.get("title") ?? ""),
      bodyMarkdown: String(formData.get("bodyMarkdown") ?? ""),
      category: String(formData.get("category") ?? "general"),
    });
    revalidatePath(`/${orgSlug}/documents/${templateId}`);
    return { status: "success", message: "Template saved." };
  } catch (error) {
    return { status: "error", message: isAppError(error) ? error.message : "Could not save." };
  }
}

export async function submitShortlistFeedbackAction(formData: FormData): Promise<AgencyActionState> {
  const token = String(formData.get("token") ?? "");
  const itemId = String(formData.get("itemId") ?? "");
  const interest = String(formData.get("interest") ?? "unknown") as
    | "unknown"
    | "interested"
    | "maybe"
    | "pass";
  const feedback = String(formData.get("feedback") ?? "");
  try {
    const { submitBuyerShortlistFeedback } = await import("@/lib/agency/portals");
    const { getDb } = await import("@/lib/db/client");
    const ok = await submitBuyerShortlistFeedback(token, itemId, interest, feedback, getDb());
    if (!ok) return { status: "error", message: "Invalid or expired link." };
    return { status: "success", message: "Thanks — your feedback was saved." };
  } catch {
    return { status: "error", message: "Could not save feedback." };
  }
}
