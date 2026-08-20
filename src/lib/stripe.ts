/* ============================================================
   Stripe adapter.

   The platform is fully usable without Stripe keys: `isSandbox()`
   flips checkout into a local order flow that exercises exactly the
   same order records, entitlement grant and success page. Drop the
   keys in .env.local and the real gateway takes over with no other
   code change.
   ============================================================ */
import Stripe from "stripe";
import { getPlan, stripePriceId, type BillingCycle, type Currency } from "./plans";
import type { PlanId } from "./schema";

let client: Stripe | null = null;

export function stripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  if (!client) client = new Stripe(key, { apiVersion: "2025-08-27.basil" });
  return client;
}

export interface SessionInput {
  planId: PlanId;
  cycle: BillingCycle;
  currency: Currency;
  email: string;
  orderId: string;
  appUrl: string;
}

/**
 * Creates a Stripe Checkout session for a subscription.
 * Falls back to inline price data when no price id is configured, so a
 * fresh Stripe account works before the catalog is set up.
 */
export async function createCheckoutSession(
  input: SessionInput
): Promise<{ url: string; id: string } | null> {
  const s = stripe();
  if (!s) return null;

  const plan = getPlan(input.planId);
  const priceId = stripePriceId(input.planId, input.cycle);
  const amount = input.cycle === "yearly" ? plan.yearly : plan.monthly;

  const lineItem: Stripe.Checkout.SessionCreateParams.LineItem = priceId
    ? { price: priceId, quantity: 1 }
    : {
        quantity: 1,
        price_data: {
          currency: "eur",
          unit_amount: amount,
          recurring: { interval: input.cycle === "yearly" ? "year" : "month" },
          product_data: {
            name: `YourPage ${plan.name}`,
            description: plan.blurb,
          },
        },
      };

  const session = await s.checkout.sessions.create({
    mode: "subscription",
    line_items: [lineItem],
    customer_email: input.email,
    client_reference_id: input.orderId,
    allow_promotion_codes: true,
    automatic_tax: { enabled: true },
    subscription_data: {
      metadata: { orderId: input.orderId, plan: input.planId, cycle: input.cycle },
    },
    metadata: { orderId: input.orderId, plan: input.planId, cycle: input.cycle },
    success_url: `${input.appUrl}/checkout/success?order=${input.orderId}&session={CHECKOUT_SESSION_ID}`,
    cancel_url: `${input.appUrl}/checkout?plan=${input.planId}&cycle=${input.cycle}&canceled=1`,
  });

  return session.url ? { url: session.url, id: session.id } : null;
}

/** Verifies and parses an incoming webhook. Returns null if unverifiable. */
export function parseWebhook(
  body: string,
  signature: string | null
): Stripe.Event | null {
  const s = stripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!s || !secret || !signature) return null;
  try {
    return s.webhooks.constructEvent(body, signature, secret);
  } catch {
    return null;
  }
}

/** period end for a plan, used by both the real and sandbox paths */
export function periodEnd(cycle: BillingCycle): string {
  const d = new Date();
  if (cycle === "yearly") d.setFullYear(d.getFullYear() + 1);
  else d.setMonth(d.getMonth() + 1);
  return d.toISOString();
}
