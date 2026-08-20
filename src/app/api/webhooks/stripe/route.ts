/* ============================================================
   POST /api/webhooks/stripe
   The only place a subscription actually becomes active in
   production. Idempotent: replaying an event is harmless.
   ============================================================ */
import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { parseWebhook, periodEnd } from "@/lib/stripe";
import {
  activatePlan,
  cancelPlan,
  findOrderByStripeSession,
  getOrder,
  markOrderPaid,
  getUserByEmail,
  updateProfile,
} from "@/lib/store";
import type { PlanId } from "@/lib/schema";
import type { BillingCycle } from "@/lib/plans";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const raw = await req.text();
  const event = parseWebhook(raw, req.headers.get("stripe-signature"));
  if (!event) {
    return NextResponse.json(
      { error: "Signature verification failed." },
      { status: 400 }
    );
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const s = event.data.object as Stripe.Checkout.Session;
      const orderId = s.client_reference_id ?? s.metadata?.orderId ?? null;
      const email =
        s.customer_email ?? s.customer_details?.email ?? "";
      const plan = (s.metadata?.plan ?? "pro") as PlanId;
      const cycle = (s.metadata?.cycle ?? "monthly") as BillingCycle;

      if (orderId) {
        const order = (await getOrder(orderId)) ?? (await findOrderByStripeSession(s.id));
        if (order && order.status !== "paid") await markOrderPaid(order.id);
      }
      if (email) {
        const buyer = await getUserByEmail(email);
        if (buyer) {
          await updateProfile(buyer.id, {
            stripeCustomerId:
              typeof s.customer === "string" ? s.customer : (s.customer?.id ?? null),
          });
        }
        await activatePlan(email, plan, cycle, periodEnd(cycle));
      }
      break;
    }

    case "customer.subscription.updated": {
      const sub = event.data.object as Stripe.Subscription;
      const plan = (sub.metadata?.plan ?? "pro") as PlanId;
      const cycle = (sub.metadata?.cycle ?? "monthly") as BillingCycle;
      const email = await emailForCustomer(sub.customer);
      if (!email) break;
      if (sub.status === "active" || sub.status === "trialing") {
        const endsAt = (sub as unknown as { current_period_end?: number })
          .current_period_end;
        await activatePlan(
          email,
          plan,
          cycle,
          endsAt ? new Date(endsAt * 1000).toISOString() : periodEnd(cycle)
        );
      } else if (sub.status === "canceled" || sub.status === "unpaid") {
        const lapsed = await getUserByEmail(email);
        if (lapsed) await cancelPlan(lapsed.id);
      }
      break;
    }

    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      const email = await emailForCustomer(sub.customer);
      const gone = email ? await getUserByEmail(email) : null;
      if (gone) await cancelPlan(gone.id);
      break;
    }

    default:
      // every other event is acknowledged and ignored on purpose
      break;
  }

  return NextResponse.json({ received: true });
}

async function emailForCustomer(
  customer: string | Stripe.Customer | Stripe.DeletedCustomer | null
): Promise<string | null> {
  if (!customer) return null;
  if (typeof customer !== "string") {
    return "email" in customer ? (customer.email ?? null) : null;
  }
  const { stripe } = await import("@/lib/stripe");
  const s = stripe();
  if (!s) return null;
  try {
    const c = await s.customers.retrieve(customer);
    return "email" in c ? (c.email ?? null) : null;
  } catch {
    return null;
  }
}
