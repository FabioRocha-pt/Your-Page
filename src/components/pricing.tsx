"use client";
/* ============================================================
   Pricing cards — the entry point of the purchase flow.
   Cycle + currency live in component state and travel to the
   checkout as query params, so a shared link keeps the choice.
   ============================================================ */
import Link from "next/link";
import { useState } from "react";
import {
  PLANS,
  formatMoney,
  priceCents,
  yearlySavingPct,
  type BillingCycle,
  type Currency,
} from "@/lib/plans";

export function PricingCards({
  compact = false,
  currentPlan,
}: {
  compact?: boolean;
  currentPlan?: string;
}) {
  const [cycle, setCycle] = useState<BillingCycle>("monthly");
  const [currency, setCurrency] = useState<Currency>("EUR");

  return (
    <>
      <div
        style={{
          display: "flex",
          gap: 12,
          flexWrap: "wrap",
          alignItems: "center",
        }}
      >
        <div className="billing-toggle">
          <button data-on={cycle === "monthly"} onClick={() => setCycle("monthly")}>
            Monthly
          </button>
          <button data-on={cycle === "yearly"} onClick={() => setCycle("yearly")}>
            Yearly · 2 months free
          </button>
        </div>
        <div className="billing-toggle">
          <button data-on={currency === "EUR"} onClick={() => setCurrency("EUR")}>
            EUR
          </button>
          <button data-on={currency === "CVE"} onClick={() => setCurrency("CVE")}>
            CVE
          </button>
        </div>
      </div>

      <div className="pricing">
        {PLANS.map((plan) => {
          const cents = priceCents(plan, cycle);
          const perMonth = cycle === "yearly" ? Math.round(cents / 12) : cents;
          const isCurrent = currentPlan === plan.id;
          const bullets = compact ? plan.bullets.slice(0, 6) : plan.bullets;
          return (
            <article className={`price${plan.popular ? " pop" : ""}`} key={plan.id}>
              {plan.popular ? <div className="popular">MOST POPULAR</div> : null}
              <h3>{plan.name}</h3>
              <div className="amount">
                {cents === 0 ? formatMoney(0, currency) : formatMoney(perMonth, currency)}
                <small> / month</small>
              </div>
              <div className="cve">
                {cents === 0
                  ? "Free forever · no card needed"
                  : cycle === "yearly"
                    ? `${formatMoney(cents, currency)} billed yearly · save ${yearlySavingPct(plan)}%`
                    : `or ${formatMoney(plan.yearly, currency)} / year`}
              </div>
              <p
                style={{
                  color: "var(--muted)",
                  fontSize: 13,
                  lineHeight: 1.55,
                  margin: "16px 0 0",
                }}
              >
                {plan.blurb}
              </p>
              <ul>
                {bullets.map((b) => (
                  <li key={b.text} className={b.on ? "" : "off"}>
                    {b.text}
                  </li>
                ))}
              </ul>
              {isCurrent ? (
                <span className="btn" style={{ opacity: 0.6, cursor: "default" }}>
                  Current plan
                </span>
              ) : plan.monthly === 0 ? (
                <Link className="btn" href="/start">
                  {plan.ctaLabel}
                </Link>
              ) : (
                <Link
                  className={`btn ${plan.popular ? "accent" : "primary"}`}
                  href={`/checkout?plan=${plan.id}&cycle=${cycle}&currency=${currency}`}
                >
                  {plan.ctaLabel} ↗
                </Link>
              )}
            </article>
          );
        })}
      </div>
    </>
  );
}
