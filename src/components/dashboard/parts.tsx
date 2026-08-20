"use client";
/* ============================================================
   Backoffice interactions — tabs, destructive site actions,
   lead triage and the billing controls.
   ============================================================ */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Lead, Order, User } from "@/lib/store";
import { PLANS, formatMoney, getPlan } from "@/lib/plans";

const TABS = [
  { href: "/dashboard", label: "Overview", id: "overview" },
  { href: "/dashboard/leads", label: "Booking inbox", id: "leads" },
  { href: "/dashboard/billing", label: "Billing", id: "billing" },
];

export function DashTabs({ active }: { active: string }) {
  return (
    <nav className="dash-tabs">
      {TABS.map((t) => (
        <Link key={t.id} href={t.href} data-on={active === t.id}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

export function SiteActions({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  if (confirming) {
    return (
      <span style={{ display: "flex", gap: 6 }}>
        <button
          className="btn sm"
          style={{ borderColor: "var(--red)", color: "var(--red)" }}
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await fetch(`/api/sites/${id}`, { method: "DELETE" });
            router.refresh();
          }}
          title={`Delete ${title}`}
        >
          {busy ? "…" : "Delete"}
        </button>
        <button className="btn sm ghost" onClick={() => setConfirming(false)}>
          ✕
        </button>
      </span>
    );
  }

  return (
    <button
      className="btn sm ghost"
      onClick={() => setConfirming(true)}
      title="Delete page"
    >
      ⋯
    </button>
  );
}

/* ---------- lead triage ---------- */
const NEXT: Record<Lead["status"], Lead["status"]> = {
  new: "read",
  read: "won",
  won: "lost",
  lost: "new",
};

export function LeadRow({ lead }: { lead: Lead }) {
  const [status, setStatus] = useState(lead.status);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const cycle = async () => {
    const next = NEXT[status];
    setBusy(true);
    setStatus(next);
    await fetch("/api/leads/status", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: lead.id, status: next }),
    }).catch(() => undefined);
    setBusy(false);
  };

  return (
    <>
      <tr>
        <td className="who">
          <b>{lead.name}</b>
          <span>{lead.email}</span>
        </td>
        <td>
          {lead.date || "—"}
          <br />
          <span style={{ color: "var(--muted)", fontSize: 11 }}>{lead.city}</span>
        </td>
        <td>
          {lead.eventType || "—"}
          <br />
          <span style={{ color: "var(--muted)", fontSize: 11 }}>
            {lead.budget || "budget not given"}
          </span>
        </td>
        <td>
          <button
            className={`tag ${status === "new" ? "new" : status === "won" ? "won" : ""}`}
            style={{ cursor: "pointer" }}
            disabled={busy}
            onClick={cycle}
            title="Click to advance status"
          >
            {status}
          </button>
        </td>
        <td style={{ textAlign: "right" }}>
          <button className="btn sm ghost" onClick={() => setOpen((v) => !v)}>
            {open ? "Hide" : "Read"}
          </button>
        </td>
      </tr>
      {open ? (
        <tr>
          <td colSpan={5} style={{ background: "var(--soft)" }}>
            <p style={{ margin: "0 0 14px", lineHeight: 1.7, maxWidth: 640 }}>
              {lead.message || "No message attached."}
            </p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <a
                className="btn sm accent"
                href={`mailto:${lead.email}?subject=Re: ${encodeURIComponent(
                  lead.eventType || "Booking"
                )} — ${lead.date}`}
              >
                Reply by email ↗
              </a>
              <span className="pill">via /p/{lead.siteSlug}</span>
              <span className="pill">
                {new Date(lead.createdAt).toLocaleString("en-GB")}
              </span>
            </div>
          </td>
        </tr>
      ) : null}
    </>
  );
}

/* ---------- billing ---------- */
export function BillingControls({
  user,
  orders,
}: {
  user: User;
  orders: Order[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const plan = getPlan(user.plan);

  const cancel = async () => {
    setBusy(true);
    await fetch("/api/billing/cancel", { method: "POST" });
    router.refresh();
    setBusy(false);
  };

  return (
    <>
      <div className="stat-grid" style={{ gridTemplateColumns: "repeat(3,1fr)" }}>
        <div className="stat">
          <span>Current plan</span>
          <b style={{ fontSize: 30 }}>{plan.name}</b>
          <em>
            {user.subscriptionStatus === "active"
              ? `billed ${user.cycle}`
              : "no active subscription"}
          </em>
        </div>
        <div className="stat">
          <span>Renews</span>
          <b style={{ fontSize: 30 }}>
            {user.currentPeriodEnd
              ? new Date(user.currentPeriodEnd).toLocaleDateString("en-GB", {
                  day: "2-digit",
                  month: "short",
                })
              : "—"}
          </b>
          <em>{user.currentPeriodEnd ? "auto-renew on" : "nothing scheduled"}</em>
        </div>
        <div className="stat">
          <span>Lifetime paid</span>
          <b style={{ fontSize: 30 }}>
            {formatMoney(
              orders
                .filter((o) => o.status === "paid")
                .reduce((n, o) => n + o.totalCents, 0),
              user.currency
            )}
          </b>
          <em>{orders.filter((o) => o.status === "paid").length} invoices</em>
        </div>
      </div>

      <div className="dash-head" style={{ margin: "34px 0 16px" }}>
        <div>
          <div className="eyebrow">Change plan</div>
          <h1 style={{ fontSize: 30 }}>Move up or down anytime</h1>
        </div>
        {user.plan !== "free" ? (
          <button className="btn" disabled={busy} onClick={cancel}>
            {busy ? "Cancelling…" : "Cancel subscription"}
          </button>
        ) : null}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12 }}>
        {PLANS.map((p) => {
          const current = p.id === user.plan;
          return (
            <div
              className="card"
              key={p.id}
              style={{
                borderColor: current ? "var(--orange)" : undefined,
                borderRadius: 22,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                }}
              >
                <b style={{ fontSize: 19, letterSpacing: "-.03em" }}>{p.name}</b>
                <span style={{ color: "var(--muted)", fontSize: 12 }}>
                  {formatMoney(p.monthly, user.currency)}/mo
                </span>
              </div>
              <p
                style={{
                  color: "var(--muted)",
                  fontSize: 12.5,
                  lineHeight: 1.55,
                  margin: "10px 0 16px",
                }}
              >
                {p.blurb}
              </p>
              {current ? (
                <span className="btn sm block" style={{ opacity: 0.55 }}>
                  Current
                </span>
              ) : p.monthly === 0 ? (
                <button className="btn sm block" disabled={busy} onClick={cancel}>
                  Downgrade to Free
                </button>
              ) : (
                <Link
                  className="btn sm accent block"
                  href={`/checkout?plan=${p.id}&cycle=${user.cycle}&currency=${user.currency}`}
                >
                  Switch to {p.name} ↗
                </Link>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
