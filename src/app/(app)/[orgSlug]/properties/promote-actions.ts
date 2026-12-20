"use server";

import { requireOrg } from "@/lib/authz/guards";
import { createPromotionCheckout } from "@/lib/platform-admin/promotions/service";

export async function startPromotionCheckoutAction(
  orgSlug: string,
  propertyId: string,
  packageId: string,
): Promise<{ ok: boolean; checkoutUrl?: string | null; message?: string }> {
  try {
    const context = await requireOrg(orgSlug);
    const result = await createPromotionCheckout(context, propertyId, packageId);
    if (!result.configured) {
      return { ok: false, message: "Stripe is not configured." };
    }
    return { ok: true, checkoutUrl: result.checkoutUrl };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Checkout failed" };
  }
}