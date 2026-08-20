"use client";
/* ============================================================
   Checkout — collects billing identity, then hands off to the
   gateway. In sandbox mode it routes to a local confirmation step
   that exercises the same order + entitlement path.
   ============================================================ */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  formatMoney,
  getPlan,
  quote,
  yearlySavingPct,
  type BillingCycle,
  type Currency,
} from "@/lib/plans";
import type { PlanId } from "@/lib/schema";

const COUNTRIES = [
  { code: "CV", name: "Cabo Verde", vat: false },
  { code: "PT", name: "Portugal", vat: true },
  { code: "ES", name: "Spain", vat: true },
  { code: "FR", name: "France", vat: true },
  { code: "DE", name: "Germany", vat: true },
  { code: "NL", name: "Netherlands", vat: true },
  { code: "GB", name: "United Kingdom", vat: false },
  { code: "BR", name: "Brazil", vat: false },
  { code: "US", name: "United States", vat: false },
];

export function CheckoutForm({
  plan: planId,
  cycle: initialCycle,
  currency: initialCurrency,
  sandbox,
  email: knownEmail,
  canceled,
}: {
  plan: PlanId;
  cycle: BillingCycle;
  currency: Currency;
  sandbox: boolean;
  email: string;
  canceled: boolean;
}) {
  const router = useRouter();
  const plan = getPlan(planId);

  const [cycle, setCycle] = useState<BillingCycle>(initialCycle);
  const [currency, setCurrency] = useState<Currency>(initialCurrency);
  const [email, setEmail] = useState(knownEmail === "demo@yourpage.app" ? "" : knownEmail);
  const [name, setName] = useState("");
  const [country, setCountry] = useState("CV");
  const [company, setCompany] = useState("");
  const [vatId, setVatId] = useState("");
  const [method, setMethod] = useState<"card" | "transfer">("card");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(
    canceled ? "Checkout was cancelled. Nothing was charged." : null
  );

  const vatCountry = COUNTRIES.find((c) => c.code === country)?.vat ?? false;
  const withVat = vatCountry && !vatId.trim();
  const q = useMemo(
    () => quote(planId, cycle, currency, withVat),
    [planId, cycle, currency, withVat]
  );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan: planId,
          cycle,
          currency,
          email,
          name,
          company,
          vatId,
          country,
          withVat,
        }),
      });
      const j = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !j.url) {
        setError(j.error ?? "Could not start checkout.");
        setBusy(false);
        return;
      }
      if (j.url.startsWith("http")) window.location.href = j.url;
      else router.push(j.url);
    } catch {
      setError("Network error. Try again.");
      setBusy(false);
    }
  }

  return (
    <div className="shell">
      <div className="checkout">
        <div>
          <Link
            href="/pricing"
            className="micro"
            style={{ display: "inline-block", marginBottom: 16 }}
          >
            ← Back to plans
          </Link>
          <div className="co-panel">
            <h2>Checkout</h2>
            <p className="sub">
              You are subscribing to <b style={{ color: "var(--text)" }}>YourPage {plan.name}</b>. Cancel
              any time — your page stays online on Free.
            </p>

            {sandbox ? (
              <div className="sandbox-note">
                <b>Sandbox mode.</b> No payment provider is configured, so no card is
                collected and nothing is charged. The order, the entitlement grant and
                the receipt are real records in the platform — the same ones Stripe
                writes in production.
              </div>
            ) : null}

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

            <form onSubmit={submit}>
              <div className="pane-title" style={{ margin: "6px 0 12px" }}>
                <span>1 — Billing cycle</span>
              </div>
              <div className="pay-methods">
                <button
                  type="button"
                  className="pay-method"
                  data-on={cycle === "monthly"}
                  onClick={() => setCycle("monthly")}
                >
                  <b>Monthly</b>
                  <span>{formatMoney(plan.monthly, currency)} / month</span>
                </button>
                <button
                  type="button"
                  className="pay-method"
                  data-on={cycle === "yearly"}
                  onClick={() => setCycle("yearly")}
                >
                  <b>Yearly · save {yearlySavingPct(plan)}%</b>
                  <span>{formatMoney(plan.yearly, currency)} / year</span>
                </button>
              </div>

              <div className="pane-title" style={{ margin: "18px 0 12px" }}>
                <span>2 — Who is paying</span>
              </div>
              <div className="row2">
                <div className="field">
                  <label>Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@artist.com"
                  />
                </div>
                <div className="field">
                  <label>Artist / full name</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="NVRA"
                  />
                </div>
              </div>
              <div className="row2">
                <div className="field">
                  <label>Country</label>
                  <select value={country} onChange={(e) => setCountry(e.target.value)}>
                    {COUNTRIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Display currency</label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as Currency)}
                  >
                    <option value="EUR">EUR — euro</option>
                    <option value="CVE">CVE — escudo</option>
                  </select>
                </div>
              </div>
              <div className="row2">
                <div className="field">
                  <label>Company (optional)</label>
                  <input
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Label / agency"
                  />
                </div>
                <div className="field">
                  <label>VAT number (optional)</label>
                  <input
                    value={vatId}
                    onChange={(e) => setVatId(e.target.value)}
                    placeholder="PT123456789"
                  />
                  <span className="hint">
                    {vatCountry
                      ? withVat
                        ? "VAT is added below. Enter a valid ID to reverse-charge."
                        : "Reverse charge applied."
                      : "No VAT for your country."}
                  </span>
                </div>
              </div>

              <div className="pane-title" style={{ margin: "18px 0 12px" }}>
                <span>3 — How you want to pay</span>
              </div>
              <div className="pay-methods">
                <button
                  type="button"
                  className="pay-method"
                  data-on={method === "card"}
                  onClick={() => setMethod("card")}
                >
                  <b>Card · SEPA</b>
                  <span>{sandbox ? "Simulated" : "Visa, Mastercard, Amex"}</span>
                </button>
                <button
                  type="button"
                  className="pay-method"
                  data-on={method === "transfer"}
                  onClick={() => setMethod("transfer")}
                  disabled={cycle !== "yearly"}
                  title={
                    cycle === "yearly"
                      ? "Local transfer in CVE"
                      : "Annual plans only"
                  }
                >
                  <b>Local transfer (CVE)</b>
                  <span>
                    {cycle === "yearly"
                      ? "Annual plans · invoice by email"
                      : "Annual plans only"}
                  </span>
                </button>
              </div>

              <button className="btn accent block" disabled={busy} style={{ marginTop: 20 }}>
                {busy
                  ? "Opening checkout…"
                  : method === "transfer"
                    ? `Request an invoice · ${formatMoney(q.totalCents, currency)}`
                    : sandbox
                      ? `Continue to sandbox payment · ${formatMoney(q.totalCents, currency)}`
                      : `Pay ${formatMoney(q.totalCents, currency)}`}
              </button>
              <p className="micro" style={{ marginTop: 12, lineHeight: 1.6 }}>
                By subscribing you agree to the YourPage terms. Renews automatically
                every {cycle === "yearly" ? "year" : "month"} until cancelled. Cancel
                from the billing page at any time.
              </p>
            </form>
          </div>
        </div>

        {/* -------- order summary -------- */}
        <aside className="summary">
          <div className="top">
            <span>Your plan</span>
            <b>YourPage {plan.name}</b>
            <p
              style={{
                margin: "8px 0 0",
                color: "var(--muted)",
                fontSize: 13,
                lineHeight: 1.55,
              }}
            >
              {plan.blurb}
            </p>
          </div>
          <div className="lines">
            <div className="l">
              <span>
                {plan.name} · {cycle === "yearly" ? "12 months" : "1 month"}
              </span>
              <b>{formatMoney(q.subtotalCents, currency)}</b>
            </div>
            {cycle === "yearly" ? (
              <div className="l">
                <span>Annual discount</span>
                <b style={{ color: "var(--green)" }}>−{yearlySavingPct(plan)}%</b>
              </div>
            ) : null}
            <div className="l">
              <span>VAT {withVat ? "23%" : "(not applicable)"}</span>
              <b>{formatMoney(q.vatCents, currency)}</b>
            </div>
            <div className="l">
              <span>Effective monthly</span>
              <b>{formatMoney(q.perMonthCents, currency)}</b>
            </div>
          </div>
          <div className="total">
            <span>Total today</span>
            <b>{formatMoney(q.totalCents, currency)}</b>
          </div>
          <div className="fine">
            {currency === "CVE"
              ? "Displayed in escudos at the fixed peg (1 EUR = 110,265 CVE). Card payments settle in euro."
              : "Charged in euro. Cape Verde escudo settlement is available on annual plans."}
            <div style={{ marginTop: 10 }}>
              What unlocks immediately:
              <ul style={{ margin: "8px 0 0 16px", padding: 0, lineHeight: 1.7 }}>
                {plan.bullets
                  .filter((b) => b.on)
                  .slice(0, 5)
                  .map((b) => (
                    <li key={b.text}>{b.text}</li>
                  ))}
              </ul>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
