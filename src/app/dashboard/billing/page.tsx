import type { Metadata } from "next";
import { Grain, SiteFooter } from "@/components/chrome";
import { Nav } from "@/components/chrome-server";
import { BillingControls, DashTabs } from "@/components/dashboard/parts";
import { listOrders } from "@/lib/store";
import { requireUser } from "@/lib/session";
import { formatMoney, isSandbox } from "@/lib/plans";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Billing" };

export default async function BillingPage() {
  const user = await requireUser("/dashboard/billing");
  const orders = await listOrders(user.id);

  return (
    <>
      <Grain />
      <Nav />
      <main>
        <div className="shell dash">
          <div className="dash-head">
            <div>
              <div className="eyebrow">Account</div>
              <h1>Billing</h1>
              <p className="micro" style={{ marginTop: 10 }}>
                {user.email}
                {isSandbox() ? " · sandbox gateway" : " · Stripe"}
              </p>
            </div>
          </div>

          <DashTabs active="billing" />
          <BillingControls user={user} orders={orders} />

          <div className="dash-head" style={{ margin: "38px 0 16px" }}>
            <div>
              <div className="eyebrow">History</div>
              <h1 style={{ fontSize: 30 }}>Invoices</h1>
            </div>
          </div>

          {orders.length ? (
            <div className="card" style={{ padding: 0, overflow: "hidden" }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Plan</th>
                    <th>Date</th>
                    <th>Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.id}>
                      <td className="mono" style={{ fontSize: 11 }}>
                        {o.id}
                      </td>
                      <td style={{ textTransform: "capitalize" }}>
                        {o.planId} · {o.cycle}
                      </td>
                      <td>{new Date(o.createdAt).toLocaleDateString("en-GB")}</td>
                      <td>{formatMoney(o.totalCents, o.currency)}</td>
                      <td>
                        <span className={`tag ${o.status === "paid" ? "won" : ""}`}>
                          {o.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="card empty-state">
              <span className="big">▤</span>
              <p style={{ maxWidth: 360, margin: "0 auto" }}>
                No invoices yet — you are on the Free plan.
              </p>
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
