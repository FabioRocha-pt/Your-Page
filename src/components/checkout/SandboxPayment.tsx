"use client";
/* ============================================================
   Sandbox payment sheet — stands in for the Stripe hosted page.
   It calls the same settlement endpoint the webhook calls, so the
   entitlement path is exercised for real.
   ============================================================ */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatMoney } from "@/lib/plans";
import type { Order } from "@/lib/store";

export function SandboxPayment({ order }: { order: Order }) {
  const router = useRouter();
  const [busy, setBusy] = useState<"paid" | "declined" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function settle(outcome: "paid" | "declined") {
    setBusy(outcome);
    setError(null);
    try {
      const res = await fetch("/api/checkout/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: order.id, outcome }),
      });
      const j = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(j.error ?? "Payment failed.");
        setBusy(null);
        return;
      }
      router.push(`/checkout/success?order=${order.id}`);
    } catch {
      setError("Network error.");
      setBusy(null);
    }
  }

  return (
    <div className="shell" style={{ maxWidth: 520, padding: "140px 0 100px" }}>
      <div className="co-panel">
        <span
          className="pill"
          style={{ marginBottom: 16, display: "inline-flex", borderColor: "var(--cyan)" }}
        >
          Sandbox gateway
        </span>
        <h2>Confirm payment</h2>
        <p className="sub">
          This screen stands in for the payment provider. Choose an outcome to see how
          the platform handles it.
        </p>

        <div className="receipt" style={{ margin: "0 0 20px" }}>
          <div className="r">
            <span>Order</span>
            <b className="mono">{order.id}</b>
          </div>
          <div className="r">
            <span>Plan</span>
            <b style={{ textTransform: "capitalize" }}>
              {order.planId} · {order.cycle}
            </b>
          </div>
          <div className="r">
            <span>Account</span>
            <b>{order.email}</b>
          </div>
          <div className="r">
            <span>Subtotal</span>
            <b>{formatMoney(order.subtotalCents, order.currency)}</b>
          </div>
          <div className="r">
            <span>VAT</span>
            <b>{formatMoney(order.vatCents, order.currency)}</b>
          </div>
          <div className="r">
            <span>Total</span>
            <b style={{ fontSize: 17 }}>
              {formatMoney(order.totalCents, order.currency)}
            </b>
          </div>
        </div>

        {error ? (
          <div
            className="sandbox-note"
            style={{
              borderColor: "var(--red)",
              background: "color-mix(in srgb,var(--red) 8%,transparent)",
            }}
          >
            {error}
          </div>
        ) : null}

        <div style={{ display: "grid", gap: 9 }}>
          <button
            className="btn accent block"
            disabled={busy !== null}
            onClick={() => settle("paid")}
          >
            {busy === "paid" ? "Settling…" : "Approve payment ✓"}
          </button>
          <button
            className="btn block"
            disabled={busy !== null}
            onClick={() => settle("declined")}
          >
            {busy === "declined" ? "…" : "Simulate a decline"}
          </button>
          <Link className="btn ghost block" href="/pricing">
            Cancel
          </Link>
        </div>

        <p className="micro" style={{ marginTop: 16, lineHeight: 1.65 }}>
          In production this page is replaced by Stripe Checkout and settlement arrives
          on <span className="mono">/api/webhooks/stripe</span>. Both paths call the
          same <span className="mono">activatePlan()</span> routine, so entitlements
          cannot drift between environments.
        </p>
      </div>
    </div>
  );
}
