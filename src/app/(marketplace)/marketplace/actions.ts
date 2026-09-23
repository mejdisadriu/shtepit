"use server";

import { headers } from "next/headers";

import { submitMarketplaceInquiry } from "@/lib/marketplace/inquiries";
import { createPendingSavedSearch } from "@/lib/marketplace/saved-searches";
import { marketplaceInquirySchema, toFieldErrors as inquiryFieldErrors } from "@/lib/validation/marketplace";
import {
  savedSearchFormSchema,
  toFieldErrors as savedSearchFieldErrors,
} from "@/lib/validation/marketplace-saved-search";

export type InquiryActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
};

export const initialInquiryActionState: InquiryActionState = { status: "idle" };

export type SavedSearchActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
};

export const initialSavedSearchActionState: SavedSearchActionState = { status: "idle" };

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
