"use server";

import { revalidatePath } from "next/cache";

import {
  approveAgency,
  suspendAgency,
  verifyAgency,
} from "@/lib/platform-admin/mutations/agencies";
import {
  adminEditListingFields,
  approveListing,
  deleteFraudulentListing,
  rejectListing,
  restoreListing,
  suspendListing,
} from "@/lib/platform-admin/mutations/listings";
import { upsertPromotionPackage, promotionPackageInputSchema } from "@/lib/platform-admin/mutations/packages";
import { resolveListingReport } from "@/lib/platform-admin/mutations/reports";
import {
  reactivatePlatformUser,
  suspendPlatformUser,
} from "@/lib/platform-admin/mutations/users";
import { requirePlatformAdminUser } from "@/lib/platform-admin/guards";

export type AdminActionState = { ok: boolean; message?: string };

export async function adminApproveListingAction(propertyId: string): Promise<AdminActionState> {
  try {
    const ctx = await requirePlatformAdminUser();
    await approveListing(ctx, propertyId);
    revalidatePath("/admin/listings");
    return { ok: true };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function adminRejectListingAction(
  propertyId: string,
  reason: string,
): Promise<AdminActionState> {
  try {
    const ctx = await requirePlatformAdminUser();
    await rejectListing(ctx, propertyId, reason);
    revalidatePath("/admin/listings");
    return { ok: true };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function adminSuspendListingAction(
  propertyId: string,
  reason: string,
): Promise<AdminActionState> {
  try {
    const ctx = await requirePlatformAdminUser();
    await suspendListing(ctx, propertyId, reason);
    revalidatePath("/admin/listings");
    return { ok: true };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function adminRestoreListingAction(propertyId: string): Promise<AdminActionState> {
  try {
    const ctx = await requirePlatformAdminUser();
    await restoreListing(ctx, propertyId);
    revalidatePath("/admin/listings");
    return { ok: true };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function adminDeleteListingAction(
  propertyId: string,
  reason: string,
): Promise<AdminActionState> {
  try {
    const ctx = await requirePlatformAdminUser();
    await deleteFraudulentListing(ctx, propertyId, reason);
    revalidatePath("/admin/listings");
    return { ok: true };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function adminEditListingAction(
  propertyId: string,
  patch: { title?: string; description?: string; price?: string },
): Promise<AdminActionState> {
  try {
    const ctx = await requirePlatformAdminUser();
    await adminEditListingFields(ctx, propertyId, patch);
    revalidatePath("/admin/listings");
    return { ok: true };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function adminSuspendUserAction(userId: string, reason: string): Promise<AdminActionState> {
  try {
    const ctx = await requirePlatformAdminUser();
    await suspendPlatformUser(ctx, userId, reason);
    revalidatePath("/admin/users");
    return { ok: true };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function adminReactivateUserAction(userId: string): Promise<AdminActionState> {
  try {
    const ctx = await requirePlatformAdminUser();
    await reactivatePlatformUser(ctx, userId);
    revalidatePath("/admin/users");
    return { ok: true };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function adminAgencyAction(
  organizationId: string,
  action: "approve" | "verify" | "suspend",
  reason?: string,
): Promise<AdminActionState> {
  try {
    const ctx = await requirePlatformAdminUser();
    if (action === "approve") await approveAgency(ctx, organizationId);
    if (action === "verify") await verifyAgency(ctx, organizationId);
    if (action === "suspend") await suspendAgency(ctx, organizationId, reason ?? "");
    revalidatePath("/admin/agencies");
    return { ok: true };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function adminResolveReportAction(
  reportId: string,
  status: "resolved" | "dismissed" | "in_review",
  note?: string,
): Promise<AdminActionState> {
  try {
    const ctx = await requirePlatformAdminUser();
    await resolveListingReport(ctx, reportId, status, note);
    revalidatePath("/admin/reports");
    return { ok: true };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function adminUpdatePackageAction(
  packageId: string,
  formData: FormData,
): Promise<AdminActionState> {
  return adminSavePackageAction(formData, packageId);
}

export async function adminSavePackageFormAction(formData: FormData): Promise<void> {
  await adminSavePackageAction(formData);
}

export async function adminUpdatePackageFormAction(
  packageId: string,
  formData: FormData,
): Promise<void> {
  await adminSavePackageAction(formData, packageId);
}

export async function adminSavePackageAction(
  formData: FormData,
  packageId?: string,
): Promise<AdminActionState> {
  try {
    const ctx = await requirePlatformAdminUser();
    const featuresRaw = String(formData.get("features") ?? "");
    const features = featuresRaw
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    const parsed = promotionPackageInputSchema.parse({
      slug: formData.get("slug"),
      name: formData.get("name"),
      description: formData.get("description"),
      priceCents: formData.get("priceCents"),
      currency: formData.get("currency") ?? "EUR",
      durationDays: formData.get("durationDays"),
      tier: formData.get("tier"),
      features,
      active: formData.get("active") === "on",
      sortOrder: formData.get("sortOrder") ?? 0,
    });
    await upsertPromotionPackage(ctx, parsed, packageId);
    revalidatePath("/admin/packages");
    return { ok: true };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}