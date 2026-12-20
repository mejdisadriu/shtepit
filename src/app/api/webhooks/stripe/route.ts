import { NextResponse } from "next/server";
import type Stripe from "stripe";

import { env } from "@/lib/config/env";
import { fulfillPaidPromotionOrder } from "@/lib/platform-admin/promotions/service";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const secret = env().STRIPE_WEBHOOK_SECRET;
  const stripeKey = env().STRIPE_SECRET_KEY;
  if (!secret || !stripeKey) {
    return NextResponse.json({ error: "Stripe not configured" }, { status: 503 });
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  const body = await request.text();
  const { default: Stripe } = await import("stripe");
  const stripe = new Stripe(stripeKey, { apiVersion: "2025-02-24.acacia" });

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, secret);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const orderId = session.metadata?.promotionOrderId ?? session.client_reference_id;
    const paymentIntent =
      typeof session.payment_intent === "string"
        ? session.payment_intent
        : session.payment_intent?.id;
    if (orderId && session.payment_status === "paid") {
      await fulfillPaidPromotionOrder(orderId, paymentIntent ?? session.id);
    }
  }

  return NextResponse.json({ received: true });
}