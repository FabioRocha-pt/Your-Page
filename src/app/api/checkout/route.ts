/* ============================================================
   POST /api/checkout
   Creates the order record, then either hands off to Stripe Checkout
   or returns a sandbox confirmation URL.
   ============================================================ */
import { NextResponse } from "next/server";
import { getPlan, quote, type BillingCycle, type Currency } from "@/lib/plans";
import { createOrder, updateProfile } from "@/lib/store";
import { createCheckoutSession } from "@/lib/stripe";
import { apiUser } from "@/lib/session";
import type { PlanId } from "@/lib/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface Body {
  plan?: string;
  cycle?: string;
  currency?: string;
  email?: string;
  name?: string;
  company?: string;
  vatId?: string;
  country?: string;
  withVat?: boolean;
}

export async function POST(req: Request) {
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const planId = (body.plan ?? "pro") as PlanId;
  const plan = getPlan(planId);
  if (plan.monthly === 0) {
    return NextResponse.json(
      { error: "The Free plan needs no checkout — create a page instead." },
      { status: 400 }
    );
  }

  /* Buying requires an account. The old flow accepted any typed email and
     silently created one, which meant a purchase could be attached to an
     address the buyer did not control. */
  const user = await apiUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sign in before subscribing.", signIn: true },
      { status: 401 }
    );
  }
  const email = user.email;

  const cycle: BillingCycle = body.cycle === "yearly" ? "yearly" : "monthly";
  const currency: Currency = body.currency === "CVE" ? "CVE" : "EUR";
  const country = (body.country || "CV").toUpperCase().slice(0, 2);
  const q = quote(planId, cycle, currency, Boolean(body.withVat));

  await updateProfile(user.id, {
    name: body.name || undefined,
    currency,
    cycle,
  });

  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL ?? new URL(req.url).origin;

  const order = await createOrder({
    ownerId: user.id,
    email,
    planId,
    cycle,
    currency,
    subtotalCents: q.subtotalCents,
    vatCents: q.vatCents,
    totalCents: q.totalCents,
    provider: process.env.STRIPE_SECRET_KEY ? "stripe" : "sandbox",
    stripeSessionId: null,
    company: body.company || null,
    vatId: body.vatId || null,
    country,
  });

  // real gateway
  const session = await createCheckoutSession({
    planId,
    cycle,
    currency,
    email,
    orderId: order.id,
    appUrl,
  });

  return session
    ? NextResponse.json({ url: session.url, orderId: order.id, mode: "stripe" })
    : NextResponse.json({
        url: `/checkout/confirm?order=${order.id}`,
        orderId: order.id,
        mode: "sandbox",
      });
}
