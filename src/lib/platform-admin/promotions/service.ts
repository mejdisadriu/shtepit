import "server-only";

import { addDays } from "@/lib/dates/add-days";
import { eq } from "drizzle-orm";

import { env, resolvePublicAppUrl } from "@/lib/config/env";
import { getDb } from "@/lib/db/client";
import {
  promotionOrders,
  promotionPackages,
  propertyPromotions,
  properties,
} from "@/lib/db/schema";
import type { OrgContext } from "@/lib/authz/guards";
import { ForbiddenError, NotFoundError } from "@/lib/errors";

export async function listActivePromotionPackages() {
  return getDb()
    .select()
    .from(promotionPackages)
    .where(eq(promotionPackages.active, true))
    .orderBy(promotionPackages.sortOrder);
}

export async function createPromotionCheckout(
  context: OrgContext,
  propertyId: string,
  packageId: string,
): Promise<{ orderId: string; checkoutUrl: string | null; configured: boolean }> {
  const stripeKey = env().STRIPE_SECRET_KEY;
  if (!stripeKey) {
    return { orderId: "", checkoutUrl: null, configured: false };
  }

  const [pkg] = await getDb()
    .select()
    .from(promotionPackages)
    .where(eq(promotionPackages.id, packageId))
    .limit(1);
  if (!pkg?.active) throw new NotFoundError("Promotion package not found.");

  const [property] = await getDb()
    .select()
    .from(properties)
    .where(eq(properties.id, propertyId))
    .limit(1);
  if (!property || property.organizationId !== context.organization.id) {
    throw new ForbiddenError("You cannot promote this listing.");
  }
  if (property.listingModerationStatus !== "approved" || property.status !== "active") {
    throw new ForbiddenError("Only approved active listings can be promoted.");
  }

  const [order] = await getDb()
    .insert(promotionOrders)
    .values({
      packageId: pkg.id,
      propertyId,
      organizationId: context.organization.id,
      purchaserUserId: context.user.id,
      status: "pending_payment",
      amountCents: pkg.priceCents,
      currency: pkg.currency,
      paymentProvider: "stripe",
      metadata: { packageSlug: pkg.slug, tier: pkg.tier },
    })
    .returning({ id: promotionOrders.id });

  const { default: Stripe } = await import("stripe");
  const stripe = new Stripe(stripeKey, { apiVersion: "2025-02-24.acacia" });
  const appUrl = resolvePublicAppUrl();

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    client_reference_id: order!.id,
    metadata: {
      promotionOrderId: order!.id,
      propertyId,
      organizationId: context.organization.id,
      packageId: pkg.id,
    },
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: pkg.currency.toLowerCase(),
          unit_amount: pkg.priceCents,
          product_data: {
            name: pkg.name,
            description: pkg.description ?? undefined,
          },
        },
      },
    ],
    success_url: `${appUrl}/${context.organization.slug}/properties/${propertyId}/promote?paid=1&order=${order!.id}`,
    cancel_url: `${appUrl}/${context.organization.slug}/properties/${propertyId}/promote?cancelled=1`,
  });

  await getDb()
    .update(promotionOrders)
    .set({ providerCheckoutId: session.id })
    .where(eq(promotionOrders.id, order!.id));

  if (!session.url) throw new ForbiddenError("Payment session could not be created.");
  return { orderId: order!.id, checkoutUrl: session.url, configured: true };
}

/** Called only from verified Stripe webhook — never from client actions directly. */
export async function fulfillPaidPromotionOrder(orderId: string, providerReference: string) {
  const db = getDb();
  const [order] = await db
    .select()
    .from(promotionOrders)
    .where(eq(promotionOrders.id, orderId))
    .limit(1);
  if (!order) throw new NotFoundError("Order not found.");
  if (order.status === "paid") return;

  const [pkg] = await db
    .select()
    .from(promotionPackages)
    .where(eq(promotionPackages.id, order.packageId))
    .limit(1);
  if (!pkg) throw new NotFoundError("Package missing.");

  const [property] = await db
    .select({ city: properties.city })
    .from(properties)
    .where(eq(properties.id, order.propertyId))
    .limit(1);

  const now = new Date();
  const expiresAt = addDays(now, pkg.durationDays);

  await db
    .update(promotionOrders)
    .set({
      status: "paid",
      paidAt: now,
      activatedAt: now,
      expiresAt,
      providerReference,
    })
    .where(eq(promotionOrders.id, orderId));

  await db.insert(propertyPromotions).values({
    propertyId: order.propertyId,
    organizationId: order.organizationId,
    orderId: order.id,
    tier: pkg.tier,
    city: pkg.tier === "location_boost" ? property?.city ?? null : null,
    startsAt: now,
    expiresAt,
    active: true,
  });
}