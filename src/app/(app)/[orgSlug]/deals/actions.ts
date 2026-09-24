"use server";

import { revalidatePath } from "next/cache";

import { requireOrg } from "@/lib/authz/guards";
import {
  createDeal,
  deleteDeal,
  transitionDealStatus,
  updateDeal,
} from "@/lib/deals/mutations/deals";
import { uploadDealDocument } from "@/lib/deals/mutations/documents";
import {
  cancelNotaryAppointment,
  completeNotaryAppointment,
  confirmNotaryAppointment,
  rescheduleNotaryAppointment,
  scheduleNotaryAppointment,
} from "@/lib/notary/mutations";
import { isAppError } from "@/lib/errors";
import {
  dealFormSchema,
  dealStatusTransitionSchema,
  dealUpdateSchema,
} from "@/lib/validation/deals";
import {
  notaryAppointmentFormSchema,
  notaryRescheduleSchema,
  toFieldErrors as notaryFieldErrors,
} from "@/lib/validation/notary";

export type DealActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  dealId?: string;
  fieldErrors?: Record<string, string[]>;
};

function revalidateDeals(slug: string, dealId?: string, clientId?: string, propertyId?: string) {
  revalidatePath(`/${slug}/deals`);
  revalidatePath(`/${slug}`);
  if (dealId) revalidatePath(`/${slug}/deals/${dealId}`);
  if (clientId) revalidatePath(`/${slug}/clients/${clientId}`);
  if (propertyId) revalidatePath(`/${slug}/properties/${propertyId}`);
}

function formObject(formData: FormData): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of formData.entries()) {
    out[key] = value;
  }
  return out;
}

export async function createDealAction(
  _previous: DealActionState,
  formData: FormData,
): Promise<DealActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  try {
    const context = await requireOrg(slug, "deal:create");
    const parsed = dealFormSchema.safeParse(formObject(formData));
    if (!parsed.success) {
      return {
        status: "error",
        fieldErrors: Object.fromEntries(
          Object.entries(parsed.error.flatten().fieldErrors).map(([k, v]) => [k, v ?? []]),
        ),
      };
    }
    const { id } = await createDeal(context, parsed.data);
    revalidateDeals(slug, id, parsed.data.clientId, parsed.data.propertyId);
    return { status: "success", dealId: id, message: "Deal created." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function updateDealAction(formData: FormData): Promise<DealActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  const dealId = String(formData.get("dealId") ?? "");
  try {
    const context = await requireOrg(slug, "deal:read");
    const parsed = dealUpdateSchema.safeParse(formObject(formData));
    if (!parsed.success) {
      return { status: "error", message: "Invalid deal fields." };
    }
    await updateDeal(context, dealId, parsed.data);
    revalidateDeals(slug, dealId);
    return { status: "success", message: "Deal updated." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function transitionDealStatusAction(formData: FormData): Promise<DealActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  const dealId = String(formData.get("dealId") ?? "");
  try {
    const context = await requireOrg(slug, "deal:read");
    const parsed = dealStatusTransitionSchema.safeParse({
      status: formData.get("status"),
      cancellationReason: formData.get("cancellationReason") ?? undefined,
    });
    if (!parsed.success) {
      return { status: "error", message: "Invalid status change." };
    }
    await transitionDealStatus(context, dealId, parsed.data);
    revalidateDeals(slug, dealId);
    return { status: "success", message: "Deal status updated." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function deleteDealAction(formData: FormData): Promise<DealActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  const dealId = String(formData.get("dealId") ?? "");
  try {
    const context = await requireOrg(slug, "deal:delete");
    await deleteDeal(context, dealId);
    revalidateDeals(slug);
    return { status: "success", message: "Deal deleted." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function uploadDealDocumentAction(formData: FormData): Promise<DealActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  const dealId = String(formData.get("dealId") ?? "");
  const label = String(formData.get("label") ?? "Document");
  const file = formData.get("file");
  try {
    const context = await requireOrg(slug, "deal:read");
    if (!(file instanceof File) || file.size === 0) {
      return { status: "error", message: "Choose a file to upload." };
    }
    await uploadDealDocument(context, dealId, label, file);
    revalidateDeals(slug, dealId);
    return { status: "success", message: "Document uploaded." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function scheduleNotaryAppointmentAction(formData: FormData): Promise<DealActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  const dealId = String(formData.get("dealId") ?? "");
  try {
    const context = await requireOrg(slug, "deal:read");
    const parsed = notaryAppointmentFormSchema.safeParse(formObject(formData));
    if (!parsed.success) {
      const err = notaryFieldErrors(parsed.error);
      return { status: "error", message: Object.values(err)[0] ?? "Invalid fields." };
    }
    await scheduleNotaryAppointment(context, dealId, parsed.data);
    revalidateDeals(slug, dealId);
    return { status: "success", message: "Notary appointment scheduled." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function rescheduleNotaryAppointmentAction(formData: FormData): Promise<DealActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  const dealId = String(formData.get("dealId") ?? "");
  try {
    const context = await requireOrg(slug, "deal:read");
    const parsed = notaryRescheduleSchema.safeParse(formObject(formData));
    if (!parsed.success) {
      const err = notaryFieldErrors(parsed.error);
      return { status: "error", message: Object.values(err)[0] ?? "Invalid fields." };
    }
    await rescheduleNotaryAppointment(context, dealId, parsed.data);
    revalidateDeals(slug, dealId);
    return { status: "success", message: "Notary appointment rescheduled." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function confirmNotaryAppointmentAction(formData: FormData): Promise<DealActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  const dealId = String(formData.get("dealId") ?? "");
  try {
    const context = await requireOrg(slug, "deal:read");
    await confirmNotaryAppointment(context, dealId);
    revalidateDeals(slug, dealId);
    return { status: "success", message: "Appointment marked confirmed." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function completeNotaryAppointmentAction(formData: FormData): Promise<DealActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  const dealId = String(formData.get("dealId") ?? "");
  try {
    const context = await requireOrg(slug, "deal:read");
    await completeNotaryAppointment(context, dealId);
    revalidateDeals(slug, dealId);
    return { status: "success", message: "Appointment marked completed." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function cancelNotaryAppointmentAction(formData: FormData): Promise<DealActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  const dealId = String(formData.get("dealId") ?? "");
  try {
    const context = await requireOrg(slug, "deal:read");
    await cancelNotaryAppointment(context, dealId);
    revalidateDeals(slug, dealId);
    return { status: "success", message: "Appointment cancelled." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}
