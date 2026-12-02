import Stripe from "stripe";
import { apiError, apiSuccess, requireAuthContext } from "@/lib/api/helpers";

export const runtime = "nodejs";

export async function POST() {
  const auth = await requireAuthContext();
  if (!auth.ok) return auth.response;

  const stripeSecret = process.env.STRIPE_SECRET_KEY;
  const priceId = process.env.STRIPE_PREMIUM_PRICE_ID;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  if (!stripeSecret || !priceId) {
    return apiError(
      "Billing is not configured yet. Set STRIPE_SECRET_KEY and STRIPE_PREMIUM_PRICE_ID.",
      503
    );
  }

  const stripe = new Stripe(stripeSecret);

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer_email: auth.user.email,
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${appUrl}/settings?tab=billing&checkout=success`,
    cancel_url: `${appUrl}/settings?tab=billing&checkout=canceled`,
    metadata: {
      user_id: auth.user.id,
    },
  });

  return apiSuccess({ url: session.url });
}
