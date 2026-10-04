"use server";

import { revalidatePath } from "next/cache";

import { requireOrg } from "@/lib/authz/guards";
import {
  archiveProperty,
  closePropertyListing,
  createProperty,
  deleteProperty,
  setPropertyStatus,
  setMarketplaceVisible,
  setPropertyMarketplaceWhatsappPhone,
  updateProperty,
  assignListingAgent,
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
  propertyMarketplaceWhatsappSchema,
  toFieldErrors,
} from "@/lib/validation/properties";
import { parseStatus } from "@/lib/validation/properties";

import type { PropertyActionState } from "./action-state";

function actionErrorMessage(error: unknown, fallback: string): PropertyActionState {
  if (isAppError(error)) return { status: "error", message: error.userMessage };
  const detail = error instanceof Error ? error.message : String(error);
  console.error("[nexa/properties] action failed", { detail, error });
  return { status: "error", message: fallback };
}

function revalidateProperty(slug: string, propertyId?: string) {
  revalidatePath(`/${slug}/properties`);
  revalidatePath(`/${slug}/matching`);
  revalidatePath("/");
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

    const photoFiles = formData
      .getAll("photos")
      .filter((entry): entry is File => entry instanceof File && entry.size > 0);

    let uploadedPhotos = 0;
    let uploadError: string | null = null;
    for (const file of photoFiles) {
      try {
        await uploadPropertyImage(context, id, file);
        uploadedPhotos += 1;
      } catch (error) {
        const msg = actionErrorMessage(
          error,
          "Photo upload failed. Configure Vercel Blob (STORAGE_DRIVER=vercel_blob).",
        );
        uploadError ??= msg.message ?? null;
        console.error("[nexa/properties] createProperty photo upload failed", error);
      }
    }

    revalidateProperty(slug, id);
    const baseMessage = "Property created.";
    const message =
      photoFiles.length === 0
        ? baseMessage
        : uploadedPhotos === photoFiles.length
          ? `${baseMessage} ${uploadedPhotos} photo(s) added.`
          : uploadedPhotos > 0
            ? `${baseMessage} ${uploadedPhotos} of ${photoFiles.length} photos added — add the rest on the property page.`
            : `${baseMessage} Photos could not be uploaded — ${uploadError ?? "check object storage on Vercel (Blob) and try again on the property page."}`;
    return { status: "success", propertyId: id, message };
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
    return actionErrorMessage(error, "Could not save listing.");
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
  console.log("========== NEXA_ALERT_TRACE setPropertyStatusAction ENTER ==========");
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

export async function closePropertyListingAction(
  formData: FormData,
): Promise<PropertyActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  const partyName = String(formData.get("partyName") ?? "").trim();
  try {
    const context = await requireOrg(slug, "property:read");
    const parsed = propertyIdSchema.safeParse({ propertyId: formData.get("propertyId") });
    if (!parsed.success) return { status: "error", message: "Invalid property." };
    if (partyName.length < 2) {
      return { status: "error", message: "Shkruani emrin e blerësit ose qiramarrësit." };
    }
    await closePropertyListing(context, parsed.data.propertyId, partyName);
    revalidateProperty(slug, parsed.data.propertyId);
    return { status: "success", message: "Statusi u përditësua." };
  } catch (error) {
    return actionErrorMessage(error, "Nuk u përditësua statusi.");
  }
}

export async function setMarketplaceVisibleAction(formData: FormData): Promise<PropertyActionState> {
  console.log("========== NEXA_ALERT_TRACE setMarketplaceVisibleAction ENTER ==========");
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

export async function setPropertyMarketplaceWhatsappAction(
  formData: FormData,
): Promise<PropertyActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  try {
    const context = await requireOrg(slug, "property:read");
    const parsed = propertyMarketplaceWhatsappSchema.safeParse({
      propertyId: formData.get("propertyId"),
      marketplaceWhatsappPhone: formData.get("marketplaceWhatsappPhone") ?? "",
    });
    if (!parsed.success) {
      return { status: "error", fieldErrors: toFieldErrors(parsed.error) };
    }
    await setPropertyMarketplaceWhatsappPhone(
      context,
      parsed.data.propertyId,
      parsed.data.marketplaceWhatsappPhone,
    );
    revalidateProperty(slug, parsed.data.propertyId);
    return { status: "success", message: "WhatsApp number saved." };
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
    console.error("[nexa/properties] uploadPropertyImageAction failed", {
      propertyId,
      slug,
      error,
    });
    return actionErrorMessage(error, "Could not upload photo.");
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
    return actionErrorMessage(error, "Could not upload document.");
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
    return actionErrorMessage(error, "Could not remove photo.");
  }
}

export async function assignListingAgentAction(formData: FormData): Promise<PropertyActionState> {
  const slug = String(formData.get("orgSlug") ?? "");
  const propertyId = String(formData.get("propertyId") ?? "");
  const raw = String(formData.get("listingAgentId") ?? "").trim();
  try {
    const context = await requireOrg(slug, "property:read");
    await assignListingAgent(context, propertyId, raw || null);
    revalidateProperty(slug, propertyId);
    return { status: "success", message: "Listing agent updated." };
  } catch (error) {
    if (isAppError(error)) return { status: "error", message: error.userMessage };
    throw error;
  }
}
