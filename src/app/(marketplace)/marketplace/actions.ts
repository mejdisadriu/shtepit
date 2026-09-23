"use server";

import { headers } from "next/headers";

import { submitMarketplaceInquiry } from "@/lib/marketplace/inquiries";
import { marketplaceInquirySchema, toFieldErrors } from "@/lib/validation/marketplace";

export type InquiryActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
};

export const initialInquiryActionState: InquiryActionState = { status: "idle" };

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
    return { status: "error", fieldErrors: toFieldErrors(parsed.error) };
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
