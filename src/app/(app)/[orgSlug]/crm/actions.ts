"use server";

import { revalidatePath } from "next/cache";

import { requireOrg } from "@/lib/authz/guards";
import { seedDemoClients } from "@/lib/crm/demo-seed";
import { logManualActivity } from "@/lib/crm/mutations/activities";
import {
  assignClient,
  bulkAssignClients,
  bulkChangeStage,
  bulkDeleteClients,
  changeClientStage,
  createClient,
  deleteClient,
  updateClient,
} from "@/lib/crm/mutations/clients";
import { addNote, deleteNote, updateNote } from "@/lib/crm/mutations/notes";
import { createTask, setTaskStatus } from "@/lib/crm/mutations/tasks";
import { isAppError } from "@/lib/errors";
import {
  assignClientSchema,
  bulkAssignSchema,
  bulkClientIdsSchema,
  bulkStageSchema,
  clientFormSchema,
  logActivitySchema,
  noteBodySchema,
  noteUpdateSchema,
  stageChangeSchema,
  taskFormSchema,
  taskStatusSchema,
  toFieldErrors,
} from "@/lib/validation/crm";

export type CrmActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
  clientId?: string;
};

export const initialCrmActionState: CrmActionState = { status: "idle" };

function revalidateCrm(slug: string, clientId?: string) {
  revalidatePath(`/${slug}/leads`);
  revalidatePath(`/${slug}/clients`);
  if (clientId) revalidatePath(`/${slug}/clients/${clientId}`);
}

function formObject(formData: FormData): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of formData.entries()) {
    if (key.endsWith("[]")) {
      const base = key.slice(0, -2);
      const list = (out[base] as string[] | undefined) ?? [];
      list.push(String(value));
      out[base] = list;
    } else {
      out[key] = value;
    }
  }
  return out;
}

export async function createClientAction(
  _previous: CrmActionState,
  formData: FormData,
): Promise<CrmActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  try {
    const context = await requireOrg(slug, "client:create");
    const parsed = clientFormSchema.safeParse(formObject(formData));
    if (!parsed.success) {
      return { status: "error", fieldErrors: toFieldErrors(parsed.error) };
    }

    const { id } = await createClient(context, parsed.data);
    revalidateCrm(slug, id);
    return { status: "success", clientId: id, message: "Client created." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function updateClientAction(
  _previous: CrmActionState,
  formData: FormData,
): Promise<CrmActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  const clientId = String(formData.get("clientId") ?? "");
  try {
    const context = await requireOrg(slug, "client:read");
    const parsed = clientFormSchema.safeParse(formObject(formData));
    if (!parsed.success) {
      return { status: "error", fieldErrors: toFieldErrors(parsed.error) };
    }

    await updateClient(context, clientId, parsed.data);
    revalidateCrm(slug, clientId);
    return { status: "success", message: "Saved." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function changeStageAction(formData: FormData): Promise<CrmActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  try {
    const context = await requireOrg(slug, "client:read");
    const parsed = stageChangeSchema.safeParse({
      clientId: formData.get("clientId"),
      stage: formData.get("stage"),
    });
    if (!parsed.success) {
      return { status: "error", message: "Invalid stage change." };
    }

    await changeClientStage(context, parsed.data.clientId, parsed.data.stage);
    revalidateCrm(slug, parsed.data.clientId);
    return { status: "success", message: "Stage updated." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function assignClientAction(formData: FormData): Promise<CrmActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  try {
    const context = await requireOrg(slug, "client:assign");
    const parsed = assignClientSchema.safeParse({
      clientId: formData.get("clientId"),
      assignedAgentId: formData.get("assignedAgentId"),
    });
    if (!parsed.success) {
      return { status: "error", message: "Invalid assignment." };
    }

    await assignClient(context, parsed.data.clientId, parsed.data.assignedAgentId);
    revalidateCrm(slug, parsed.data.clientId);
    return { status: "success", message: "Assignment updated." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function deleteClientAction(formData: FormData): Promise<CrmActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  const clientId = String(formData.get("clientId") ?? "");
  try {
    const context = await requireOrg(slug, "client:delete");
    await deleteClient(context, clientId);
    revalidateCrm(slug);
    return { status: "success", message: "Client deleted." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function bulkAssignAction(formData: FormData): Promise<CrmActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  try {
    const context = await requireOrg(slug, "client:assign");
    const ids = formData.getAll("clientIds").map(String);
    const parsed = bulkAssignSchema.safeParse({
      clientIds: ids,
      assignedAgentId: formData.get("assignedAgentId"),
    });
    if (!parsed.success) return { status: "error", message: "Invalid bulk assign." };

    const count = await bulkAssignClients(
      context,
      parsed.data.clientIds,
      parsed.data.assignedAgentId,
    );
    revalidateCrm(slug);
    return { status: "success", message: `Updated ${count} client(s).` };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function bulkStageAction(formData: FormData): Promise<CrmActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  try {
    const context = await requireOrg(slug, "client:read");
    const parsed = bulkStageSchema.safeParse({
      clientIds: formData.getAll("clientIds").map(String),
      stage: formData.get("stage"),
    });
    if (!parsed.success) return { status: "error", message: "Invalid bulk stage change." };

    const count = await bulkChangeStage(context, parsed.data.clientIds, parsed.data.stage);
    revalidateCrm(slug);
    return { status: "success", message: `Moved ${count} client(s).` };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function bulkDeleteAction(formData: FormData): Promise<CrmActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  try {
    const context = await requireOrg(slug, "client:delete");
    const parsed = bulkClientIdsSchema.safeParse({
      clientIds: formData.getAll("clientIds").map(String),
    });
    if (!parsed.success) return { status: "error", message: "Nothing selected." };

    await bulkDeleteClients(context, parsed.data.clientIds);
    revalidateCrm(slug);
    return { status: "success", message: "Deleted selected clients." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function addNoteAction(formData: FormData): Promise<CrmActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  try {
    const context = await requireOrg(slug, "client:read");
    const parsed = noteBodySchema.safeParse({
      clientId: formData.get("clientId"),
      body: formData.get("body"),
    });
    if (!parsed.success) {
      return { status: "error", fieldErrors: toFieldErrors(parsed.error) };
    }

    await addNote(context, parsed.data.clientId, parsed.data.body);
    revalidateCrm(slug, parsed.data.clientId);
    return { status: "success", message: "Note added." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function updateNoteAction(formData: FormData): Promise<CrmActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  try {
    const context = await requireOrg(slug, "client:read");
    const parsed = noteUpdateSchema.safeParse({
      noteId: formData.get("noteId"),
      body: formData.get("body"),
      pinned: formData.get("pinned") === "true",
    });
    if (!parsed.success) {
      return { status: "error", fieldErrors: toFieldErrors(parsed.error) };
    }

    await updateNote(context, parsed.data.noteId, parsed.data.body, parsed.data.pinned);
    revalidateCrm(slug, String(formData.get("clientId") ?? ""));
    return { status: "success", message: "Note saved." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function deleteNoteAction(formData: FormData): Promise<CrmActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  try {
    const context = await requireOrg(slug, "client:read");
    const noteId = String(formData.get("noteId") ?? "");
    await deleteNote(context, noteId);
    revalidateCrm(slug, String(formData.get("clientId") ?? ""));
    return { status: "success", message: "Note deleted." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function createTaskAction(formData: FormData): Promise<CrmActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  try {
    const context = await requireOrg(slug, "client:read");
    const parsed = taskFormSchema.safeParse(formObject(formData));
    if (!parsed.success) {
      return { status: "error", fieldErrors: toFieldErrors(parsed.error) };
    }

    await createTask(context, {
      clientId: parsed.data.clientId,
      title: parsed.data.title,
      description: parsed.data.description,
      priority: parsed.data.priority,
      dueAt: parsed.data.dueAt,
      assignedToId: parsed.data.assignedToId,
    });
    revalidateCrm(slug, parsed.data.clientId);
    return { status: "success", message: "Task created." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function setTaskStatusAction(formData: FormData): Promise<CrmActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  try {
    const context = await requireOrg(slug, "client:read");
    const parsed = taskStatusSchema.safeParse({
      taskId: formData.get("taskId"),
      status: formData.get("status"),
    });
    if (!parsed.success) return { status: "error", message: "Invalid task update." };

    await setTaskStatus(context, parsed.data.taskId, parsed.data.status);
    revalidateCrm(slug, String(formData.get("clientId") ?? ""));
    return { status: "success", message: "Task updated." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function logActivityAction(formData: FormData): Promise<CrmActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  try {
    const context = await requireOrg(slug, "client:read");
    const parsed = logActivitySchema.safeParse({
      clientId: formData.get("clientId"),
      type: formData.get("type"),
      summary: formData.get("summary"),
      detail: formData.get("detail"),
    });
    if (!parsed.success) {
      return { status: "error", fieldErrors: toFieldErrors(parsed.error) };
    }

    await logManualActivity(
      context,
      parsed.data.clientId,
      parsed.data.type,
      parsed.data.summary,
      parsed.data.detail,
    );
    revalidateCrm(slug, parsed.data.clientId);
    return { status: "success", message: "Activity logged." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function seedDemoAction(formData: FormData): Promise<CrmActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  try {
    const context = await requireOrg(slug, "client:create");
    const { created } = await seedDemoClients(context);
    revalidateCrm(slug);
    return { status: "success", message: `Added ${created} demo clients.` };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function seedDemoFormAction(formData: FormData): Promise<void> {
  await seedDemoAction(formData);
}
