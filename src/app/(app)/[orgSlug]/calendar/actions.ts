"use server";

import { revalidatePath } from "next/cache";

import { requireOrg } from "@/lib/authz/guards";
import { isAppError } from "@/lib/errors";
import {
  cancelViewing,
  completeViewing,
  confirmViewing,
  deleteViewing,
  markViewingNoShow,
  reassignViewingAgent,
  rescheduleViewing,
  scheduleViewing,
} from "@/lib/viewings/mutations";
import {
  isViewingConflictConfirmationRequired,
  type ViewingConflictConfirmationRequired,
} from "@/lib/viewings/errors";
import {
  viewingRescheduleSchema,
  viewingScheduleSchema,
  toViewingFieldErrors,
} from "@/lib/validation/viewings";

export type ViewingActionState = {
  status: "idle" | "success" | "error" | "conflict";
  message?: string;
  viewingId?: string;
  fieldErrors?: Record<string, string>;
  conflicts?: ViewingConflictConfirmationRequired["conflicts"];
};

function revalidateViewingPaths(
  slug: string,
  ids?: { clientId?: string; propertyId?: string; viewingId?: string },
) {
  revalidatePath(`/${slug}/calendar`);
  revalidatePath(`/${slug}`);
  if (ids?.clientId) revalidatePath(`/${slug}/clients/${ids.clientId}`);
  if (ids?.propertyId) revalidatePath(`/${slug}/properties/${ids.propertyId}`);
}

function formObject(formData: FormData): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of formData.entries()) {
    out[key] = value;
  }
  return out;
}

export async function scheduleViewingAction(formData: FormData): Promise<ViewingActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  try {
    const context = await requireOrg(slug, "viewing:create");
    const parsed = viewingScheduleSchema.safeParse(formObject(formData));
    if (!parsed.success) {
      return { status: "error", fieldErrors: toViewingFieldErrors(parsed.error) };
    }

    const assignedAgentId =
      parsed.data.assignedAgentId.trim() || context.user.id;

    const { viewingId } = await scheduleViewing(context, {
      ...parsed.data,
      assignedAgentId,
    });

    revalidateViewingPaths(slug, {
      clientId: parsed.data.clientId,
      propertyId: parsed.data.propertyId,
      viewingId,
    });

    return { status: "success", viewingId, message: "Viewing scheduled." };
  } catch (error) {
    if (isViewingConflictConfirmationRequired(error)) {
      return {
        status: "conflict",
        message: error.userMessage,
        conflicts: error.conflicts,
      };
    }
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function confirmViewingAction(formData: FormData): Promise<ViewingActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  const viewingId = String(formData.get("viewingId") ?? "");
  try {
    const context = await requireOrg(slug, "viewing:update_own");
    await confirmViewing(context, viewingId);
    revalidateViewingPaths(slug, { viewingId });
    return { status: "success", message: "Viewing confirmed." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function cancelViewingAction(formData: FormData): Promise<ViewingActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  const viewingId = String(formData.get("viewingId") ?? "");
  try {
    const context = await requireOrg(slug, "viewing:update_own");
    await cancelViewing(context, viewingId);
    revalidateViewingPaths(slug, { viewingId });
    return { status: "success", message: "Viewing cancelled." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function completeViewingAction(formData: FormData): Promise<ViewingActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  const viewingId = String(formData.get("viewingId") ?? "");
  try {
    const context = await requireOrg(slug, "viewing:update_own");
    await completeViewing(context, viewingId);
    revalidateViewingPaths(slug, { viewingId });
    return { status: "success", message: "Viewing marked completed." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function markViewingNoShowAction(formData: FormData): Promise<ViewingActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  const viewingId = String(formData.get("viewingId") ?? "");
  try {
    const context = await requireOrg(slug, "viewing:update_own");
    await markViewingNoShow(context, viewingId);
    revalidateViewingPaths(slug, { viewingId });
    return { status: "success", message: "Marked as no-show." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function rescheduleViewingAction(formData: FormData): Promise<ViewingActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  const viewingId = String(formData.get("viewingId") ?? "");
  try {
    const context = await requireOrg(slug, "viewing:update_own");
    const parsed = viewingRescheduleSchema.safeParse(formObject(formData));
    if (!parsed.success) {
      return { status: "error", fieldErrors: toViewingFieldErrors(parsed.error) };
    }
    await rescheduleViewing(context, viewingId, parsed.data);
    revalidateViewingPaths(slug, { viewingId });
    return { status: "success", message: "Viewing rescheduled." };
  } catch (error) {
    if (isViewingConflictConfirmationRequired(error)) {
      return {
        status: "conflict",
        message: error.userMessage,
        conflicts: error.conflicts,
      };
    }
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function deleteViewingAction(formData: FormData): Promise<ViewingActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  const viewingId = String(formData.get("viewingId") ?? "");
  try {
    const context = await requireOrg(slug, "viewing:delete");
    await deleteViewing(context, viewingId);
    revalidateViewingPaths(slug, { viewingId });
    return { status: "success", message: "Viewing deleted." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function reassignViewingAgentAction(formData: FormData): Promise<ViewingActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  const viewingId = String(formData.get("viewingId") ?? "");
  const assignedAgentId = String(formData.get("assignedAgentId") ?? "");
  try {
    const context = await requireOrg(slug, "viewing:update");
    await reassignViewingAgent(context, viewingId, assignedAgentId);
    revalidateViewingPaths(slug, { viewingId });
    return { status: "success", message: "Agent reassigned." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}
