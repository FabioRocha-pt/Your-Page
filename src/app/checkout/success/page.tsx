import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Grain } from "@/components/chrome";
import { Nav } from "@/components/chrome-server";
import { activatePlan, getOrder, listSites, markOrderPaid } from "@/lib/store";
import { formatMoney, getPlan } from "@/lib/plans";
import { periodEnd } from "@/lib/stripe";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Welcome to Pro" };

export default async function SuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string; session?: string }>;
}) {
  const { order: id } = await searchParams;
  if (!id) notFound();
  let order = await getOrder(id);
  if (!order) notFound();

  // Returning from Stripe the webhook usually lands first; if it has not,
  // settle here so the customer is never left on the old plan.
  if (order.status !== "paid") {
    order = (await markOrderPaid(order.id)) ?? order;
    await activatePlan(order.email, order.planId, order.cycle, periodEnd(order.cycle));
  }

  const plan = getPlan(order.planId);
  // the order carries the buyer's user id; email is only for the receipt
  const sites = order.ownerId ? await listSites(order.ownerId) : [];
  const first = sites[0];

  return (
    <>
      <Grain />
      <Nav />
      <main>
        <div className="shell">
          <div className="success-wrap">
            <div className="success-mark">✓</div>
            <h1>
              You are on {plan.name}.
              <br />
              <span className="gradient">Go build it.</span>
            </h1>
            <p>
              Everything unlocked on this account immediately — including the pages you
              already published. Nothing to migrate, nothing to rebuild.
            </p>

            <div className="receipt">
              <div className="r">
                <span>Receipt</span>
                <b className="mono">{order.id}</b>
              </div>
              <div className="r">
                <span>Plan</span>
                <b style={{ textTransform: "capitalize" }}>
                  {plan.name} · billed {order.cycle}
                </b>
              </div>
              <div className="r">
                <span>Account</span>
                <b>{order.email}</b>
              </div>
              <div className="r">
                <span>Paid</span>
                <b>{formatMoney(order.totalCents, order.currency)}</b>
              </div>
              <div className="r">
                <span>Method</span>
                <b style={{ textTransform: "capitalize" }}>{order.provider}</b>
              </div>
              <div className="r">
                <span>Renews</span>
                <b>
                  {new Date(periodEnd(order.cycle)).toLocaleDateString("en-GB", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </b>
              </div>
            </div>

            <div className="next-steps">
              <Link className="next-step" href={first ? `/builder/${first.id}` : "/start"}>
                <span className="n">01</span>
                <div>
                  <b>{first ? "Open the builder" : "Create your first page"}</b>
                  <span>
                    {first
                      ? `Continue editing ${first.title}`
                      : "Pick a template and start filling it in"}
                  </span>
                </div>
              </Link>
              <Link className="next-step" href="/examples">
                <span className="n">02</span>
                <div>
                  <b>Unlock the pointer effects</b>
                  <span>Tilt, spotlight and magnetic pull are now available</span>
                </div>
              </Link>
              <Link className="next-step" href="/dashboard/billing">
                <span className="n">03</span>
                <div>
                  <b>Manage billing</b>
                  <span>Invoices, plan changes, cancellation</span>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
