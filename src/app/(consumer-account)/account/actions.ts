"use server";

import { revalidatePath } from "next/cache";

import { createProperty, deleteProperty, setPropertyStatus, updateProperty } from "@/lib/properties/mutations/properties";
import { uploadPropertyImage } from "@/lib/properties/mutations/media";
import { isObjectStorageConfigured } from "@/lib/config/integrations";
import { getDb } from "@/lib/db/client";
import { properties } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { normalizeAuthEmail } from "@/lib/auth/email-registration";
import {
  privateSellerOrgContext,
  requirePrivateSeller,
} from "@/lib/private-seller/guards";
import { getPriceInsight } from "@/lib/market-intelligence/comparables";
import { ensureGuestListingsMembership } from "@/lib/properties/guest-listings-org";
import { getPrivateSellerProperty } from "@/lib/private-seller/queries";
import {
  accountFormFieldsFromFormData,
  accountFormValuesFromFormData,
  accountPropertyFormSchema,
  firstFieldErrorMessage,
  toAccountPropertyFieldErrors,
} from "@/lib/validation/account-property";
import { propertyFormSchema } from "@/lib/validation/properties";
import { ForbiddenError, isAppError } from "@/lib/errors";
import { ZodError } from "zod";

import type { AccountPropertyActionState } from "./action-state";

export async function createAccountPropertyAction(
  _prev: AccountPropertyActionState,
  formData: FormData,
): Promise<AccountPropertyActionState> {
  const submitted = accountFormValuesFromFormData(formData);
  let ctx;
  try {
    ctx = await requirePrivateSeller();
  } catch (error) {
    const msg =
      error instanceof ForbiddenError
        ? error.userMessage
        : "Nuk u hap paneli i shitësit. Dil dhe hy përsëri.";
    return { status: "error", message: msg, values: submitted };
  }
  const parsed = accountPropertyFormSchema.safeParse(accountFormFieldsFromFormData(formData));
  if (!parsed.success) {
    const fieldErrors = toAccountPropertyFieldErrors(parsed.error);
    return {
      status: "error",
      fieldErrors,
      message: firstFieldErrorMessage(fieldErrors) ?? "Kontrollo fushat e detyrueshme.",
      values: submitted,
    };
  }

  await ensureGuestListingsMembership(ctx.user.id);
  const orgCtx = privateSellerOrgContext(ctx);

  try {
    const whatsappPhone =
      parsed.data.contactPhone && /^\+[1-9]\d{6,14}$/.test(parsed.data.contactPhone.trim())
        ? parsed.data.contactPhone.trim()
        : null;

    const propertyParsed = propertyFormSchema.safeParse({
      title: parsed.data.title,
      transactionType: parsed.data.transactionType,
      propertyType: parsed.data.propertyType,
      city: parsed.data.city,
      price: parsed.data.price ?? undefined,
      currency: parsed.data.currency,
      neighborhood: parsed.data.neighborhood ?? undefined,
      bedrooms: parsed.data.bedrooms ?? undefined,
      bathrooms: parsed.data.bathrooms ?? undefined,
      sizeSqm: parsed.data.sizeSqm ?? undefined,
      description: parsed.data.description ?? undefined,
      status: "active",
      marketplaceVisible: true,
      listingAgentId: null,
      marketplaceWhatsappPhone: whatsappPhone,
    });
    if (!propertyParsed.success) {
      const fieldErrors = toAccountPropertyFieldErrors(propertyParsed.error);
      return {
        status: "error",
        fieldErrors,
        message: firstFieldErrorMessage(fieldErrors) ?? "Kontrollo të dhënat e formës.",
        values: submitted,
      };
    }

    const { id } = await createProperty(orgCtx, propertyParsed.data);

    try {
      await getDb()
        .update(properties)
        .set({
          guestContactEmail: parsed.data.contactEmail
            ? normalizeAuthEmail(parsed.data.contactEmail)
            : normalizeAuthEmail(ctx.user.email),
          guestContactPhone: parsed.data.contactPhone,
        })
        .where(eq(properties.id, id));
    } catch (updateError) {
      console.error("[nexa/account] guest contact update failed", updateError);
    }

    const photoFiles = formData
      .getAll("photos")
      .filter((f): f is File => f instanceof File && f.size > 0);
    let photosFailed = 0;
    if (isObjectStorageConfigured() && photoFiles.length > 0) {
      for (const file of photoFiles) {
        try {
          await uploadPropertyImage(orgCtx, id, file);
        } catch (uploadError) {
          photosFailed += 1;
          console.error("[nexa/account] photo upload failed", uploadError);
        }
      }
    }

    revalidatePath("/account/properties");
    const message =
      photosFailed > 0
        ? "Shpallja u publikua. Disa foto nuk u ngarkuan — provo nga Ndrysho pronën."
        : "Shpallja u publikua.";
    return { status: "success", propertyId: id, message };
  } catch (error) {
    if (error instanceof ZodError) {
      const fieldErrors = toAccountPropertyFieldErrors(error);
      return {
        status: "error",
        fieldErrors,
        message: firstFieldErrorMessage(fieldErrors),
        values: submitted,
      };
    }
    console.error("[nexa/account] createAccountPropertyAction failed", error);
    const msg = isAppError(error) ? error.userMessage : "Could not save listing.";
    return { status: "error", message: msg, values: submitted };
  }
}

export async function uploadAccountPropertyPhotosAction(
  formData: FormData,
): Promise<{ ok: boolean; failed: number }> {
  const ctx = await requirePrivateSeller();
  const propertyId = String(formData.get("propertyId") ?? "");
  if (!propertyId) return { ok: false, failed: 0 };

  const existing = await getPrivateSellerProperty(ctx, propertyId);
  if (!existing) return { ok: false, failed: 0 };

  if (!isObjectStorageConfigured()) return { ok: true, failed: 0 };

  const orgCtx = privateSellerOrgContext(ctx);
  const photoFiles = formData
    .getAll("photos")
    .filter((f): f is File => f instanceof File && f.size > 0);

  let failed = 0;
  for (const file of photoFiles) {
    try {
      await uploadPropertyImage(orgCtx, propertyId, file);
    } catch (uploadError) {
      failed += 1;
      console.error("[nexa/account] photo upload failed", uploadError);
    }
  }
  revalidatePath("/account/properties");
  revalidatePath(`/listing/${propertyId}`);
  return { ok: failed === 0, failed };
}

export async function updateAccountPropertyAction(
  _prev: AccountPropertyActionState,
  formData: FormData,
): Promise<AccountPropertyActionState> {
  const ctx = await requirePrivateSeller();
  const propertyId = String(formData.get("propertyId") ?? "");
  const existing = await getPrivateSellerProperty(ctx, propertyId);
  if (!existing) {
    return { status: "error", message: "Listing not found." };
  }

  const parsed = accountPropertyFormSchema.safeParse(accountFormFieldsFromFormData(formData));
  if (!parsed.success) {
    const fieldErrors = toAccountPropertyFieldErrors(parsed.error);
    return {
      status: "error",
      fieldErrors,
      message: firstFieldErrorMessage(fieldErrors),
    };
  }

  const orgCtx = privateSellerOrgContext(ctx);
  try {
    await updateProperty(
      orgCtx,
      propertyId,
      propertyFormSchema.parse({
        title: parsed.data.title,
        transactionType: parsed.data.transactionType,
        price: parsed.data.price,
        currency: parsed.data.currency,
        city: parsed.data.city,
        neighborhood: parsed.data.neighborhood,
        propertyType: parsed.data.propertyType,
        bedrooms: parsed.data.bedrooms,
        bathrooms: parsed.data.bathrooms,
        sizeSqm: parsed.data.sizeSqm,
        description: parsed.data.description,
        status: existing.status,
        marketplaceVisible: existing.marketplaceVisible,
        marketplaceWhatsappPhone: parsed.data.contactPhone?.startsWith("+")
          ? parsed.data.contactPhone
          : existing.marketplaceWhatsappPhone,
      }),
    );

    await getDb()
      .update(properties)
      .set({
        guestContactEmail: parsed.data.contactEmail
          ? normalizeAuthEmail(parsed.data.contactEmail)
          : null,
        guestContactPhone: parsed.data.contactPhone,
      })
      .where(eq(properties.id, propertyId));
    revalidatePath("/account/properties");
    revalidatePath(`/account/properties/${propertyId}/edit`);
    return { status: "success", propertyId, message: "Listing updated." };
  } catch (error) {
    const msg = isAppError(error) ? error.userMessage : "Could not update listing.";
    return { status: "error", message: msg };
  }
}

export async function deleteAccountPropertyAction(propertyId: string): Promise<{ ok: boolean }> {
  const ctx = await requirePrivateSeller();
  const existing = await getPrivateSellerProperty(ctx, propertyId);
  if (!existing) return { ok: false };
  const orgCtx = privateSellerOrgContext(ctx);
  try {
    await deleteProperty(orgCtx, propertyId);
    revalidatePath("/account/properties");
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function markAccountPropertyClosedAction(
  propertyId: string,
): Promise<{ ok: boolean }> {
  const ctx = await requirePrivateSeller();
  const existing = await getPrivateSellerProperty(ctx, propertyId);
  if (!existing) return { ok: false };
  const orgCtx = privateSellerOrgContext(ctx);
  const nextStatus = existing.transactionType === "rent" ? "rented" : "sold";
  try {
    await setPropertyStatus(orgCtx, propertyId, nextStatus);
    revalidatePath("/account/properties");
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function fetchAccountPriceInsightAction(input: {
  propertyId: string;
  city: string;
  propertyType: string;
  transactionType: string;
  currency: string;
  neighborhood?: string;
  price?: string;
}) {
  const ctx = await requirePrivateSeller();
  const existing = await getPrivateSellerProperty(ctx, input.propertyId);
  if (!existing) {
    throw new Error("Listing not found.");
  }
  return getPriceInsight({
    city: input.city,
    propertyType: input.propertyType,
    transactionType: input.transactionType,
    currency: input.currency,
    neighborhood: input.neighborhood ?? null,
    price: input.price ?? null,
    excludePropertyId: input.propertyId,
  });
}
