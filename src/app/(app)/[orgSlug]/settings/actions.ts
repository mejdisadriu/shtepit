"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";

import { recordAuditEvent } from "@/lib/audit/log";
import { requireOrg } from "@/lib/authz/guards";
import { organizations } from "@/lib/db/schema";
import { withOrgContext } from "@/lib/db/tenant";
import { isAppError } from "@/lib/errors";
import { toFieldErrors, updateOrganizationSchema } from "@/lib/validation/auth";

export type ActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
};

export const initialActionState: ActionState = { status: "idle" };

/**
 * Renames an organization.
 *
 * Authorization is re-checked here rather than trusted from the page that
 * rendered the form — a server action is a public endpoint.
 */
export async function renameOrganization(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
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

    await withOrgContext(context.organization.id, async (tx) => {
      await tx
        .update(organizations)
        .set({ name: parsed.data.name })
        .where(eq(organizations.id, context.organization.id));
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

    return { status: "success", message: "Organization renamed." };
  } catch (error) {
    if (isAppError(error)) {
      return { status: "error", message: error.userMessage };
    }
    throw error;
  }
}
