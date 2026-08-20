/* ============================================================
   POST /api/checkout/confirm  — sandbox settlement
   Mirrors what the Stripe webhook does, so the whole purchase flow
   is testable end to end without a payment provider.
   ============================================================ */
import { NextResponse } from "next/server";
import { activatePlan, getOrder, markOrderPaid } from "@/lib/store";
import { periodEnd } from "@/lib/stripe";
import { isSandbox } from "@/lib/plans";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!isSandbox()) {
    return NextResponse.json(
      { error: "Stripe is configured — settle through the gateway." },
      { status: 400 }
    );
  }

  const { orderId, outcome } = (await req.json().catch(() => ({}))) as {
    orderId?: string;
    outcome?: "paid" | "declined";
  };
  if (!orderId) {
    return NextResponse.json({ error: "orderId is required." }, { status: 400 });
  }

  const order = await getOrder(orderId);
  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }
  if (order.status === "paid") {
    return NextResponse.json({ ok: true, order, alreadyPaid: true });
  }

  if (outcome === "declined") {
    return NextResponse.json(
      { error: "Card declined (sandbox). Nothing was charged." },
      { status: 402 }
    );
  }

  const paid = await markOrderPaid(orderId);
  const user = await activatePlan(
    order.email,
    order.planId,
    order.cycle,
    periodEnd(order.cycle)
  );

  return NextResponse.json({ ok: true, order: paid, plan: user?.plan ?? order.planId });
}
