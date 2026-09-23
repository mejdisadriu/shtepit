"use server";

import { revalidatePath } from "next/cache";

import { requireOrg } from "@/lib/authz/guards";
import {
  archiveProperty,
  createProperty,
  deleteProperty,
  setPropertyStatus,
  setMarketplaceVisible,
  updateProperty,
} from "@/lib/properties/mutations/properties";
import {
  removePropertyMedia,
  uploadPropertyDocument,
  uploadPropertyImage,
} from "@/lib/properties/mutations/media";
import { isAppError } from "@/lib/errors";
import {
  propertyFormSchema,
  propertyIdSchema,
  toFieldErrors,
} from "@/lib/validation/properties";
import { parseStatus } from "@/lib/validation/properties";

export type PropertyActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
  propertyId?: string;
};

export const initialPropertyActionState: PropertyActionState = { status: "idle" };

function revalidateProperty(slug: string, propertyId?: string) {
  revalidatePath(`/${slug}/properties`);
  revalidatePath(`/${slug}/matching`);
  revalidatePath("/marketplace");
  if (propertyId) revalidatePath(`/${slug}/properties/${propertyId}`);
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

export async function createPropertyAction(
  _prev: PropertyActionState,
  formData: FormData,
): Promise<PropertyActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  try {
    const context = await requireOrg(slug, "property:create");
    const parsed = propertyFormSchema.safeParse(formObject(formData));
    if (!parsed.success) {
      return { status: "error", fieldErrors: toFieldErrors(parsed.error) };
    }
    const { id } = await createProperty(context, parsed.data);
    revalidateProperty(slug, id);
    return { status: "success", propertyId: id, message: "Property created." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function updatePropertyAction(
  _prev: PropertyActionState,
  formData: FormData,
): Promise<PropertyActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  const propertyId = String(formData.get("propertyId") ?? "");
  try {
    const context = await requireOrg(slug, "property:read");
    const parsed = propertyFormSchema.safeParse(formObject(formData));
    if (!parsed.success) {
      return { status: "error", fieldErrors: toFieldErrors(parsed.error) };
    }
    await updateProperty(context, propertyId, parsed.data);
    revalidateProperty(slug, propertyId);
    return { status: "success", message: "Saved." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function archivePropertyAction(formData: FormData): Promise<PropertyActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  const propertyId = String(formData.get("propertyId") ?? "");
  try {
    const context = await requireOrg(slug, "property:read");
    await archiveProperty(context, propertyId);
    revalidateProperty(slug, propertyId);
    return { status: "success", message: "Property archived." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function deletePropertyAction(formData: FormData): Promise<PropertyActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  const propertyId = String(formData.get("propertyId") ?? "");
  try {
    const context = await requireOrg(slug, "property:delete");
    await deleteProperty(context, propertyId);
    revalidateProperty(slug);
    return { status: "success", message: "Property deleted." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function setPropertyStatusAction(formData: FormData): Promise<PropertyActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  try {
    const context = await requireOrg(slug, "property:read");
    const parsed = propertyIdSchema.safeParse({ propertyId: formData.get("propertyId") });
    if (!parsed.success) return { status: "error", message: "Invalid property." };
    const status = parseStatus(formData.get("status"));
    await setPropertyStatus(context, parsed.data.propertyId, status);
    revalidateProperty(slug, parsed.data.propertyId);
    return { status: "success", message: "Status updated." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function setMarketplaceVisibleAction(formData: FormData): Promise<PropertyActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  const propertyId = String(formData.get("propertyId") ?? "");
  const visible = formData.get("visible") === "true";
  try {
    const context = await requireOrg(slug, "property:read");
    await setMarketplaceVisible(context, propertyId, visible);
    revalidateProperty(slug, propertyId);
    return {
      status: "success",
      message: visible ? "Listing visible on marketplace." : "Listing hidden from marketplace.",
    };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function uploadPropertyImageAction(formData: FormData): Promise<PropertyActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  const propertyId = String(formData.get("propertyId") ?? "");
  const file = formData.get("file");
  try {
    const context = await requireOrg(slug, "property:read");
    if (!(file instanceof File) || file.size === 0) {
      return { status: "error", message: "Choose a file to upload." };
    }
    await uploadPropertyImage(context, propertyId, file);
    revalidateProperty(slug, propertyId);
    return { status: "success", message: "Photo uploaded." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function uploadPropertyDocumentAction(
  formData: FormData,
): Promise<PropertyActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  const propertyId = String(formData.get("propertyId") ?? "");
  const file = formData.get("file");
  const label = String(formData.get("label") ?? "").trim();
  try {
    const context = await requireOrg(slug, "property:read");
    if (!label) return { status: "error", message: "Document label is required." };
    if (!(file instanceof File) || file.size === 0) {
      return { status: "error", message: "Choose a file to upload." };
    }
    await uploadPropertyDocument(context, propertyId, label, file);
    revalidateProperty(slug, propertyId);
    return { status: "success", message: "Document uploaded." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}

export async function removePropertyMediaAction(formData: FormData): Promise<PropertyActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  const mediaId = String(formData.get("mediaId") ?? "");
  const propertyId = String(formData.get("propertyId") ?? "");
  try {
    const context = await requireOrg(slug, "property:read");
    await removePropertyMedia(context, mediaId);
    revalidateProperty(slug, propertyId);
    return { status: "success", message: "Removed." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}
