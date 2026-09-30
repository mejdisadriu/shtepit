"use server";

import { headers } from "next/headers";

import { submitMarketplaceInquiry } from "@/lib/marketplace/inquiries";
import {
  createPendingGuestListing,
  revokeGuestListingByManageToken,
} from "@/lib/marketplace/guest-listings";
import { createPendingSavedSearch } from "@/lib/marketplace/saved-searches";
import { marketplaceInquirySchema, toFieldErrors as inquiryFieldErrors } from "@/lib/validation/marketplace";
import {
  guestPropertyListingFormSchema,
  toFieldErrors as guestListingFieldErrors,
} from "@/lib/validation/marketplace-guest-listing";
import {
  savedSearchFormSchema,
  toFieldErrors as savedSearchFieldErrors,
} from "@/lib/validation/marketplace-saved-search";

import type {
  GuestListingActionState,
  GuestListingManageActionState,
  InquiryActionState,
  SavedSearchActionState,
} from "./action-state";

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

export async function submitGuestPropertyListingAction(
  _prev: GuestListingActionState,
  formData: FormData,
): Promise<GuestListingActionState> {
  const raw = formObject(formData);
  const amenitiesRaw = formData.getAll("amenities");
  raw.amenities = amenitiesRaw.map(String);

  const parsed = guestPropertyListingFormSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", fieldErrors: guestListingFieldErrors(parsed.error) };
  }

  const headerList = await headers();
  const result = await createPendingGuestListing(parsed.data, clientIpFromHeaders(headerList));

  if (!result.ok) {
    if (result.code === "rate_limited") {
      return { status: "error", message: "Too many requests. Try again later." };
    }
    return { status: "error", message: "Could not submit your listing." };
  }

  return {
    status: "success",
    message:
      "Check your email to confirm and publish — no account needed. The link expires in 7 days.",
  };
}

export async function revokeGuestPropertyListingAction(
  _prev: GuestListingManageActionState,
  formData: FormData,
): Promise<GuestListingManageActionState> {
  const token = String(formData.get("token") ?? "");
  if (!token) {
    return { status: "error", message: "Missing manage token." };
  }

  const result = await revokeGuestListingByManageToken(token);
  if (!result.ok) {
    return { status: "error", message: "This manage link is invalid or already used." };
  }

  return {
    status: "success",
    message: "Your listing has been removed from the marketplace.",
  };
}
