import Stripe from "stripe";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const stripeSecret = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!stripeSecret || !webhookSecret) {
    return NextResponse.json(
      { error: "Stripe webhook configuration missing." },
      { status: 503 }
    );
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing stripe-signature." }, { status: 400 });
  }

  const rawBody = await request.text();
  const stripe = new Stripe(stripeSecret);

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
  }

  const admin = createAdminClient();

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const userId = session.metadata?.user_id;
    const subscriptionId =
      typeof session.subscription === "string"
        ? session.subscription
        : session.subscription?.id;
    const customerId =
      typeof session.customer === "string" ? session.customer : session.customer?.id;

    if (userId && subscriptionId) {
      await admin
        .from("subscriptions")
        .upsert(
          {
            user_id: userId,
            plan_tier: "premium",
            status: "active",
            payment_provider: "stripe",
            provider_customer_id: customerId ?? null,
            provider_subscription_id: subscriptionId,
            current_period_start: new Date().toISOString(),
          },
          { onConflict: "user_id" }
        );
    }
  } else if (
    event.type === "customer.subscription.updated" ||
    event.type === "customer.subscription.deleted"
  ) {
    const sub = event.data.object as Stripe.Subscription;
    const isDeleted = event.type === "customer.subscription.deleted";
    const mappedStatus = isDeleted
      ? "canceled"
      : sub.status === "active" || sub.status === "trialing" || sub.status === "past_due"
      ? sub.status
      : "canceled";
    const planTier =
      mappedStatus === "active" || mappedStatus === "trialing" ? "premium" : "free";

    await admin
      .from("subscriptions")
      .update({
        plan_tier: planTier,
        status: mappedStatus,
        cancel_at_period_end: sub.cancel_at_period_end,
      })
      .eq("provider_subscription_id", sub.id);
  }

  return NextResponse.json({ received: true });
}
