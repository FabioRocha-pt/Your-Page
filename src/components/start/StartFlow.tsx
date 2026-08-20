"use client";
/* ============================================================
   Onboarding — three steps, no dead ends.
   identity → direction → account, then straight into the builder.
   ============================================================ */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { TEMPLATES } from "@/lib/templates";
import { planAllows } from "@/lib/plans";
import { slugify, type PlanId } from "@/lib/schema";

export function StartFlow({
  plan,
  email: knownEmail,
  preselect,
  siteCount,
  maxSites,
}: {
  plan: PlanId;
  email: string;
  preselect?: string;
  siteCount: number;
  maxSites: number;
}) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [template, setTemplate] = useState(preselect ?? "afterdark");
  const [email, setEmail] = useState(
    knownEmail === "demo@yourpage.app" ? "" : knownEmail
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const effectiveSlug = slugEdited ? slugify(slug) : slugify(title);
  const atCapacity = siteCount >= maxSites;

  const setName = (v: string) => {
    setTitle(v);
    if (!slugEdited) setSlug(slugify(v));
  };

  async function create() {
    setError(null);
    setBusy(true);
    try {
      if (email) {
        await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, name: title }),
        });
      }
      const res = await fetch("/api/sites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, slug: effectiveSlug, template }),
      });
      const j = (await res.json()) as {
        site?: { id: string };
        error?: string;
        upgrade?: boolean;
      };
      if (!res.ok || !j.site) {
        setError(j.error ?? "Could not create the page.");
        setBusy(false);
        return;
      }
      router.push(`/builder/${j.site.id}`);
    } catch {
      setError("Network error. Try again.");
      setBusy(false);
    }
  }

  const steps = ["Your name", "Your direction", "Your account"];

  return (
    <div className="shell" style={{ maxWidth: 900, padding: "140px 0 100px" }}>
      {/* progress */}
      <div style={{ display: "flex", gap: 8, marginBottom: 30, flexWrap: "wrap" }}>
        {steps.map((s, i) => (
          <button
            key={s}
            onClick={() => i < step && setStep(i)}
            className="pill"
            data-on={i === step}
            style={{
              cursor: i < step ? "pointer" : "default",
              background: i === step ? "var(--text)" : undefined,
              color: i === step ? "var(--invert)" : undefined,
              borderColor: i === step ? "transparent" : undefined,
              fontWeight: i === step ? 700 : 400,
              opacity: i > step ? 0.5 : 1,
            }}
          >
            {i < step ? "✓" : `0${i + 1}`} {s}
          </button>
        ))}
      </div>

      {atCapacity ? (
        <div className="co-panel">
          <h2>You have used every page on your plan</h2>
          <p className="sub">
            {siteCount} of {maxSites} pages are in use. Upgrade to add another, or edit
            an existing one.
          </p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Link className="btn accent" href="/pricing">
              See plans ↗
            </Link>
            <Link className="btn" href="/dashboard">
              Back to backoffice
            </Link>
          </div>
        </div>
      ) : (
        <div className="co-panel">
          {step === 0 ? (
            <>
              <h2>What is on the flyer?</h2>
              <p className="sub">
                Your artist name becomes the headline of the page and its address.
              </p>
              <div className="field">
                <label>Artist / project name</label>
                <input
                  autoFocus
                  value={title}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="NVRA"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && title.trim().length >= 2) setStep(1);
                  }}
                />
              </div>
              <div className="field">
                <label>Page address</label>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 0,
                    border: "1px solid var(--line)",
                    borderRadius: 13,
                    background: "var(--soft)",
                    overflow: "hidden",
                  }}
                >
                  <span
                    className="mono"
                    style={{
                      padding: "11px 0 11px 13px",
                      color: "var(--muted)",
                      fontSize: 13,
                      whiteSpace: "nowrap",
                    }}
                  >
                    yourpage.app/
                  </span>
                  <input
                    value={effectiveSlug}
                    onChange={(e) => {
                      setSlugEdited(true);
                      setSlug(e.target.value);
                    }}
                    placeholder="your-name"
                    style={{ border: 0, background: "transparent", paddingLeft: 2 }}
                  />
                </div>
                <span className="hint">
                  Letters, numbers and hyphens. You can change it later.
                </span>
              </div>
              <button
                className="btn accent block"
                disabled={title.trim().length < 2}
                onClick={() => setStep(1)}
              >
                Continue →
              </button>
            </>
          ) : null}

          {step === 1 ? (
            <>
              <h2>Pick a direction</h2>
              <p className="sub">
                Each one arrives finished, with its own type, palette and motion. You
                can switch template later without losing your content.
              </p>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill,minmax(180px,1fr))",
                  gap: 10,
                  marginBottom: 20,
                }}
              >
                {TEMPLATES.map((t) => {
                  const locked = !planAllows(plan, t.minPlan);
                  return (
                    <button
                      key={t.id}
                      className="tpl-card"
                      data-on={template === t.id}
                      disabled={locked}
                      onClick={() => setTemplate(t.id)}
                      style={{ opacity: locked ? 0.5 : 1 }}
                    >
                      <div
                        className="thumb"
                        style={{
                          height: 128,
                          backgroundImage: `url("/shots/${t.shot}.webp")`,
                        }}
                      />
                      {locked ? (
                        <span className="lock">{t.minPlan.toUpperCase()}</span>
                      ) : null}
                      <div className="meta">
                        <b>{t.name}</b>
                        <span>{t.vibe}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button className="btn" onClick={() => setStep(0)}>
                  ← Back
                </button>
                <button className="btn accent" style={{ flex: 1 }} onClick={() => setStep(2)}>
                  Continue →
                </button>
              </div>
            </>
          ) : null}

          {step === 2 ? (
            <>
              <h2>Where should enquiries go?</h2>
              <p className="sub">
                One email creates your account. No password, no card — the Free plan
                publishes a real page today.
              </p>
              <div className="field">
                <label>Your email</label>
                <input
                  autoFocus
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@artist.com"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && email.includes("@")) create();
                  }}
                />
                <span className="hint">
                  Booking enquiries from your page land in this inbox.
                </span>
              </div>

              <div
                className="receipt"
                style={{ margin: "0 0 18px", background: "var(--soft)" }}
              >
                <div className="r">
                  <span>Page</span>
                  <b>{title || "—"}</b>
                </div>
                <div className="r">
                  <span>Address</span>
                  <b className="mono">yourpage.app/{effectiveSlug || "…"}</b>
                </div>
                <div className="r">
                  <span>Template</span>
                  <b>{TEMPLATES.find((t) => t.id === template)?.name}</b>
                </div>
                <div className="r">
                  <span>Plan</span>
                  <b style={{ textTransform: "capitalize" }}>{plan}</b>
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

              <div style={{ display: "flex", gap: 8 }}>
                <button className="btn" onClick={() => setStep(1)} disabled={busy}>
                  ← Back
                </button>
                <button
                  className="btn accent"
                  style={{ flex: 1 }}
                  disabled={busy || !email.includes("@")}
                  onClick={create}
                >
                  {busy ? "Building your page…" : "Open the builder ↗"}
                </button>
              </div>
              <p className="micro" style={{ marginTop: 14, lineHeight: 1.6 }}>
                Free plan · 1 page, 6 sections, YourPage badge and ads. Upgrade whenever
                the page starts earning.
              </p>
            </>
          ) : null}
        </div>
      )}
    </div>
  );
}
