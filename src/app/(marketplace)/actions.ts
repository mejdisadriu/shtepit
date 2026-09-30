"use server";

import { headers } from "next/headers";

import { revalidatePath } from "next/cache";

import { submitMarketplaceInquiry } from "@/lib/marketplace/inquiries";
import { createPendingSavedSearch } from "@/lib/marketplace/saved-searches";
import { isObjectStorageConfigured } from "@/lib/config/integrations";
import { createGuestListing } from "@/lib/properties/guest-listings";
import { uploadGuestPropertyImage } from "@/lib/properties/guest-media";
import { marketplaceInquirySchema, toFieldErrors as inquiryFieldErrors } from "@/lib/validation/marketplace";
import {
  guestPropertyFormSchema,
  toGuestFieldErrors,
} from "@/lib/validation/guest-property";
import {
  savedSearchFormSchema,
  toFieldErrors as savedSearchFieldErrors,
} from "@/lib/validation/marketplace-saved-search";

import type { InquiryActionState, SavedSearchActionState, GuestListingActionState } from "./action-state";

function clientIpFromHeaders(headerList: Headers): string {
  const forwarded = headerList.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return headerList.get("x-real-ip")?.trim() || "unknown";
}

export async function submitMarketplaceInquiryAction(
  _prev: InquiryActionState,
  formData: FormData,
): Promise<InquiryActionState> {
  const parsed = marketplaceInquirySchema.safeParse({
    propertyId: formData.get("propertyId"),
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    message: formData.get("message"),
    website: formData.get("website"),
  });

  if (!parsed.success) {
    return { status: "error", fieldErrors: inquiryFieldErrors(parsed.error) };
  }

  const headerList = await headers();
  const result = await submitMarketplaceInquiry(parsed.data, clientIpFromHeaders(headerList));

  switch (result.ok) {
    case true:
      return {
        status: "success",
        message: "Thanks — the agency will contact you shortly.",
      };
    case false:
      if (result.code === "rate_limited") {
        return { status: "error", message: "Too many requests. Try again later." };
      }
      if (result.code === "spam") {
        return { status: "error", message: "Could not send your message." };
      }
      return { status: "error", message: "This listing is no longer available." };
  }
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

export async function saveMarketplaceSearchAction(
  _prev: SavedSearchActionState,
  formData: FormData,
): Promise<SavedSearchActionState> {
  const parsed = savedSearchFormSchema.safeParse(formObject(formData));
  if (!parsed.success) {
    return { status: "error", fieldErrors: savedSearchFieldErrors(parsed.error) };
  }

  const headerList = await headers();
  const result = await createPendingSavedSearch(parsed.data, clientIpFromHeaders(headerList));

  if (!result.ok) {
    if (result.code === "rate_limited") {
      return { status: "error", message: "Too many requests. Try again later." };
    }
    return { status: "error", message: "Could not save your search." };
  }

  return {
    status: "success",
    message: "Check your email to confirm alerts — nothing is sent until you confirm.",
  };
}

export async function submitGuestListingAction(
  _prev: GuestListingActionState,
  formData: FormData,
): Promise<GuestListingActionState> {
  const parsed = guestPropertyFormSchema.safeParse(formObject(formData));
  if (!parsed.success) {
    return { status: "error", fieldErrors: toGuestFieldErrors(parsed.error) };
  }

  const headerList = await headers();
  const result = await createGuestListing(parsed.data, clientIpFromHeaders(headerList));

  if (!result.ok) {
    if (result.code === "rate_limited") {
      return { status: "error", message: "Shumë përpjekje. Provo përsëri më vonë." };
    }
    if (result.code === "spam") {
      return { status: "error", message: "Nuk u ruajt listimi." };
    }
    return { status: "error", message: "Shërbimi nuk është i disponueshëm." };
  }

  const photoFiles = formData
    .getAll("photos")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);

  let photoNote = "";
  if (photoFiles.length > 0) {
    if (!isObjectStorageConfigured()) {
      photoNote = " Ruajtëm listimin — shto foto pasi të konfigurohet storage.";
    } else {
      let uploaded = 0;
      for (const file of photoFiles) {
        try {
          await uploadGuestPropertyImage(result.propertyId, file);
          uploaded += 1;
        } catch (error) {
          console.error("[nexa/guest-listing] photo upload failed", error);
        }
      }
      if (uploaded > 0) {
        photoNote = ` ${uploaded} foto u ngarkuan.`;
      }
    }
  }

  revalidatePath("/");
  revalidatePath(result.listingUrl);

  const manageHref = parsed.data.contactEmail
    ? `/sign-up/private?email=${encodeURIComponent(parsed.data.contactEmail)}`
    : "/sign-up/private";

  return {
    status: "success",
    message: `Listimi u publikua.${photoNote} Kur të krijohet llogaria me të njëjtin email, pronat e tua lidhen automatikisht.`,
    propertyId: result.propertyId,
    listingUrl: result.listingUrl,
    manageHref,
  };
}
