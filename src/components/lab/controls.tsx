"use client";
/* ============================================================
   Bench chrome + control primitives for the Motion Lab.
   Every bench is the same shape: stage on the left, live controls
   on the right, code peek underneath, "use it" in the footer.
   ============================================================ */
import Link from "next/link";
import { useState } from "react";
import type { EffectDef } from "@/lib/effects";

export function Slider({
  label,
  value,
  onChange,
  min = 0,
  max = 1,
  step = 0.01,
  format,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  step?: number;
  format?: (n: number) => string;
}) {
  return (
    <div className="ctl">
      <div className="ctl-top">
        <label>{label}</label>
        <span className="ctl-val">{format ? format(value) : value.toFixed(2)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        aria-label={label}
      />
    </div>
  );
}

export function Segment<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="ctl">
      <div className="ctl-top">
        <label>{label}</label>
      </div>
      <div className="ctl-seg">
        {options.map((o) => (
          <button
            key={o.value}
            data-on={o.value === value}
            onClick={() => onChange(o.value)}
            type="button"
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Toggle({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (b: boolean) => void;
}) {
  return (
    <div className="ctl-row">
      <span>{label}</span>
      <button
        className="switch"
        data-on={value}
        onClick={() => onChange(!value)}
        role="switch"
        aria-checked={value}
        aria-label={label}
        type="button"
      />
    </div>
  );
}

/** naive syntax paint — enough to make the peek readable, no parser needed */
function paint(code: string) {
  const escaped = code
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  return escaped
    .replace(/(\/\/[^\n]*|\/\*[\s\S]*?\*\/)/g, '<span class="c">$1</span>')
    .replace(
      /\b(const|let|useParallax|useTilt|new|return|function|=&gt;|forEach|requestAnimationFrame)\b/g,
      '<span class="k">$1</span>'
    )
    .replace(/('[^']*'|`[^`]*`)/g, '<span class="s">$1</span>');
}

export function Bench({
  effect,
  stage,
  controls,
  scrolly = false,
  onApply,
}: {
  effect: EffectDef;
  stage: React.ReactNode;
  controls: React.ReactNode;
  scrolly?: boolean;
  onApply?: () => void;
}) {
  const [showCode, setShowCode] = useState(false);
  const [applied, setApplied] = useState(false);

  const apply = () => {
    if (!effect.patch) return;
    try {
      const raw = localStorage.getItem("yourpage-fx-presets");
      const presets = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
      presets[effect.id] = effect.patch;
      localStorage.setItem("yourpage-fx-presets", JSON.stringify(presets));
    } catch {
      /* storage blocked — the builder still gets the default */
    }
    onApply?.();
    setApplied(true);
    window.setTimeout(() => setApplied(false), 2200);
  };

  return (
    <section className="bench" id={effect.id}>
      <div className="bench-head">
        <div>
          <h3>{effect.title}</h3>
          <p>{effect.blurb}</p>
          <div className="bench-tags">
            {effect.tags.map((t) => (
              <span className="pill" key={t}>
                {t}
              </span>
            ))}
            <span className={`pill${effect.minPlan === "free" ? "" : " on"}`}>
              {effect.minPlan === "free" ? "Free plan" : `${effect.minPlan} plan`}
            </span>
          </div>
        </div>
        <span className="bench-num">{effect.num}</span>
      </div>

      <div className="bench-body">
        <div className={`bench-stage${scrolly ? " scrolly" : ""}`}>{stage}</div>
        <aside className="bench-panel">
          <h6>Live controls</h6>
          {controls}
          <p className="ctl-note">
            Shipped on: <b style={{ color: "var(--text)" }}>{effect.usedBy.join(", ")}</b>
          </p>
        </aside>
      </div>

      {showCode ? (
        <pre
          className="code-peek"
          dangerouslySetInnerHTML={{ __html: paint(effect.snippet) }}
        />
      ) : null}

      <div className="bench-foot">
        <span className="where">
          {effect.patch
            ? "Send this setting to the builder and it lands on your selected section."
            : "Built into the templates that use it — no setup needed."}
        </span>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button className="btn sm ghost" onClick={() => setShowCode((v) => !v)}>
            {showCode ? "Hide code" : "How it works"}
          </button>
          {effect.patch ? (
            <button className="btn sm accent" onClick={apply}>
              {applied ? "Saved to your kit ✓" : "Use this"}
            </button>
          ) : (
            <Link className="btn sm" href="/templates">
              Templates using it ↗
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
