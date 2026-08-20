"use client";
/* ============================================================
   Motion Lab benches 07–12
   ============================================================ */
import { useEffect, useRef, useState } from "react";
import { getEffect } from "@/lib/effects";
import { cover } from "@/lib/art";
import { Bench, Segment, Slider, Toggle } from "./controls";

const E = (id: string) => getEffect(id)!;

/* ============================================================
   07 — MAGNETIC
   ============================================================ */
export function MagneticBench() {
  const [strength, setStrength] = useState(0.34);
  const [radius, setRadius] = useState(170);
  const [showField, setShowField] = useState(true);
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const btns = Array.from(el.querySelectorAll<HTMLElement>("[data-magnetic]"));
    const move = (e: PointerEvent) => {
      const hr = el.getBoundingClientRect();
      el.style.setProperty("--px", `${e.clientX - hr.left}px`);
      el.style.setProperty("--py", `${e.clientY - hr.top}px`);
      for (const b of btns) {
        const r = b.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        const pull = Math.max(0, 1 - Math.hypot(dx, dy) / radius) * strength;
        b.style.transform = pull
          ? `translate(${(dx * pull).toFixed(1)}px,${(dy * pull).toFixed(1)}px) scale(${1 + pull * 0.06})`
          : "";
      }
    };
    const out = () => btns.forEach((b) => (b.style.transform = ""));
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", out);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", out);
    };
  }, [strength, radius]);

  return (
    <Bench
      effect={E("magnetic")}
      stage={
        <div
          ref={host}
          style={{
            position: "absolute",
            inset: 0,
            display: "grid",
            placeItems: "center",
            gap: 16,
            gridAutoFlow: "row",
          }}
        >
          {showField ? (
            <div
              style={{
                position: "absolute",
                inset: 0,
                pointerEvents: "none",
                background: `radial-gradient(circle ${radius}px at var(--px,50%) var(--py,50%), color-mix(in srgb,var(--orange) 12%,transparent), transparent 70%)`,
              }}
            />
          ) : null}
          <button className="mag-btn accent" data-magnetic>
            Book the night ↗
          </button>
          <button className="mag-btn" data-magnetic>
            Listen to the set
          </button>
          <button className="mag-btn" data-magnetic>
            Press kit
          </button>
          <div className="px-hint">approach a button</div>
        </div>
      }
      controls={
        <>
          <Slider
            label="Pull strength"
            value={strength}
            min={0}
            max={0.8}
            step={0.02}
            onChange={setStrength}
          />
          <Slider
            label="Field radius"
            value={radius}
            min={60}
            max={340}
            step={10}
            onChange={setRadius}
            format={(n) => `${n}px`}
          />
          <Toggle label="Visualise field" value={showField} onChange={setShowField} />
        </>
      }
    />
  );
}

/* ============================================================
   08 — GRADIENT TYPE
   ============================================================ */
export function GradientBench() {
  const [speed, setSpeed] = useState(7);
  const [spread, setSpread] = useState(250);
  const [word, setWord] = useState<"name" | "phrase">("name");
  const [paused, setPaused] = useState(false);

  return (
    <Bench
      effect={E("gradient")}
      stage={
        <div className="gt-stage">
          <div
            className="gt-word"
            style={{
              ["--gt-speed" as string]: `${speed}s`,
              backgroundSize: `${spread}% 100%`,
              animationPlayState: paused ? "paused" : "running",
            }}
          >
            {word === "name" ? "NVRA" : (
              <>
                Your stage.
                <br />
                Your page.
              </>
            )}
          </div>
          <div className="gt-sub">accent flows through the letterforms</div>
        </div>
      }
      controls={
        <>
          <Segment
            label="Sample"
            value={word}
            onChange={setWord}
            options={[
              { value: "name", label: "Artist name" },
              { value: "phrase", label: "Headline" },
            ]}
          />
          <Slider
            label="Flow duration"
            value={speed}
            min={2}
            max={20}
            step={0.5}
            onChange={setSpeed}
            format={(n) => `${n}s`}
          />
          <Slider
            label="Gradient width"
            value={spread}
            min={120}
            max={500}
            step={10}
            onChange={setSpread}
            format={(n) => `${n}%`}
          />
          <Toggle label="Pause" value={paused} onChange={setPaused} />
        </>
      }
    />
  );
}

/* ============================================================
   09 — STICKY STACK
   ============================================================ */
const STACK = [
  { h: "14 Sep — Kriol Sessions", p: "Quintal da Música · Praia · closing set 02:00" },
  { h: "27 Sep — Warehouse 07", p: "Mindelo · b2b with resident · 03:00" },
  { h: "11 Oct — Atlântico Festival", p: "Santa Maria · main stage · sunset" },
  { h: "02 Nov — Terraço", p: "Praia · rooftop · all night long" },
];

export function StickyBench() {
  const [offset, setOffset] = useState(26);
  const [scale, setScale] = useState(true);
  const [gap, setGap] = useState(14);
  const scroller = useRef<HTMLDivElement>(null);
  const [prog, setProg] = useState(0);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const h = () =>
      setProg(el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight));
    el.addEventListener("scroll", h, { passive: true });
    return () => el.removeEventListener("scroll", h);
  }, []);

  return (
    <Bench
      effect={E("sticky")}
      scrolly
      stage={
        <div ref={scroller} style={{ height: "100%", overflowY: "auto" }}>
          <div
            style={{
              position: "sticky",
              top: 0,
              zIndex: 5,
              height: 3,
              background: "var(--line)",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${prog * 100}%`,
                background: "linear-gradient(90deg,var(--orange),var(--orange2))",
              }}
            />
          </div>
          <div className="st-track" style={{ gap }}>
            {STACK.map((s, i) => (
              <div
                className="st-card"
                key={s.h}
                style={{
                  top: offset + (scale ? i * 8 : 0),
                  transform: scale ? `scale(${1 - (STACK.length - 1 - i) * 0.02})` : undefined,
                  zIndex: i,
                }}
              >
                <h4>{s.h}</h4>
                <p>{s.p}</p>
              </div>
            ))}
            <div
              style={{
                padding: 20,
                color: "var(--muted)",
                fontSize: 12,
                textAlign: "center",
              }}
            >
              the deck deals itself as you scroll
            </div>
          </div>
        </div>
      }
      controls={
        <>
          <Slider
            label="Sticky offset"
            value={offset}
            min={0}
            max={80}
            step={2}
            onChange={setOffset}
            format={(n) => `${n}px`}
          />
          <Slider
            label="Card gap"
            value={gap}
            min={0}
            max={60}
            step={2}
            onChange={setGap}
            format={(n) => `${n}px`}
          />
          <Toggle label="Depth scaling" value={scale} onChange={setScale} />
        </>
      }
    />
  );
}

/* ============================================================
   10 — AUDIO REACTIVE
   Real Web Audio when the visitor presses play; a deterministic
   synthetic spectrum otherwise, so the bench is never dead.
   ============================================================ */
const BARS = 24;

export function AudioBench() {
  const [live, setLive] = useState(false);
  const [gain, setGain] = useState(1);
  const [smooth, setSmooth] = useState(0.72);
  const [mirror, setMirror] = useState(true);
  const barsRef = useRef<(HTMLDivElement | null)[]>([]);
  const ringRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);

  /* synthetic spectrum — a few detuned sines so it looks like music */
  useEffect(() => {
    let raf = 0;
    let t = 0;
    const data = new Uint8Array(BARS);
    const tick = () => {
      t += 0.045;
      const analyser = analyserRef.current;
      if (live && analyser) {
        const buf = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(buf);
        for (let i = 0; i < BARS; i++) data[i] = buf[i] ?? 0;
      } else {
        for (let i = 0; i < BARS; i++) {
          const k = i / BARS;
          const kick = Math.max(0, Math.sin(t * 2.6)) ** 6 * (1 - k) * 220;
          const body =
            (Math.sin(t * 1.7 + i * 0.55) * 0.5 + 0.5) * 90 * (1 - k * 0.6);
          const hats = Math.max(0, Math.sin(t * 9 + i)) ** 8 * k * 120;
          data[i] = Math.min(255, kick + body + hats + 12);
        }
      }
      let peak = 0;
      for (let i = 0; i < BARS; i++) {
        const idx = mirror
          ? i < BARS / 2
            ? Math.floor(BARS / 2 - 1 - i)
            : Math.floor(i - BARS / 2)
          : i;
        const v = (data[idx] / 255) * gain;
        peak = Math.max(peak, v);
        const el = barsRef.current[i];
        if (el) el.style.height = `${6 + v * 170}px`;
      }
      if (ringRef.current)
        ringRef.current.style.transform = `scale(${1 + peak * 0.16})`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [live, gain, mirror]);

  const start = async () => {
    if (live) {
      audioRef.current?.pause();
      setLive(false);
      return;
    }
    try {
      // a short synthesised loop keeps the demo self-contained (no asset host)
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = ctxRef.current ?? new AC();
      ctxRef.current = ctx;
      await ctx.resume();

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = smooth;
      analyserRef.current = analyser;

      const master = ctx.createGain();
      master.gain.value = 0.12;
      analyser.connect(master);
      master.connect(ctx.destination);

      // 124 bpm four-on-the-floor + offbeat hat, scheduled ahead
      const bpm = 124;
      const beat = 60 / bpm;
      const start0 = ctx.currentTime + 0.06;
      for (let i = 0; i < 64; i++) {
        const at = start0 + i * beat;
        // kick
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.frequency.setValueAtTime(120, at);
        o.frequency.exponentialRampToValueAtTime(42, at + 0.14);
        g.gain.setValueAtTime(1, at);
        g.gain.exponentialRampToValueAtTime(0.001, at + 0.3);
        o.connect(g).connect(analyser);
        o.start(at);
        o.stop(at + 0.32);
        // offbeat hat
        const n = ctx.createOscillator();
        const ng = ctx.createGain();
        n.type = "square";
        n.frequency.setValueAtTime(6200 + (i % 3) * 400, at + beat / 2);
        ng.gain.setValueAtTime(0.16, at + beat / 2);
        ng.gain.exponentialRampToValueAtTime(0.001, at + beat / 2 + 0.05);
        n.connect(ng).connect(analyser);
        n.start(at + beat / 2);
        n.stop(at + beat / 2 + 0.06);
        // bass every other beat
        if (i % 2 === 0) {
          const b = ctx.createOscillator();
          const bg = ctx.createGain();
          b.type = "sawtooth";
          b.frequency.setValueAtTime(i % 8 < 4 ? 82 : 98, at);
          bg.gain.setValueAtTime(0.22, at);
          bg.gain.exponentialRampToValueAtTime(0.001, at + beat * 0.8);
          b.connect(bg).connect(analyser);
          b.start(at);
          b.stop(at + beat);
        }
      }
      setLive(true);
    } catch {
      setLive(false);
    }
  };

  useEffect(() => {
    if (analyserRef.current) analyserRef.current.smoothingTimeConstant = smooth;
  }, [smooth]);

  useEffect(
    () => () => {
      ctxRef.current?.close().catch(() => undefined);
    },
    []
  );

  return (
    <Bench
      effect={E("audio")}
      stage={
        <div className="au-stage">
          <div className="au-ring" ref={ringRef} />
          <div className="au-bars">
            {Array.from({ length: BARS }, (_, i) => (
              <div
                className="au-bar"
                key={i}
                ref={(el) => {
                  barsRef.current[i] = el;
                }}
              />
            ))}
          </div>
          <div className="au-meta">
            <b>{live ? "Live analyser" : "Synthetic spectrum"}</b>
            <span>{live ? "124 bpm · web audio" : "press play for real FFT"}</span>
          </div>
        </div>
      }
      controls={
        <>
          <button
            className={`btn sm block ${live ? "" : "accent"}`}
            onClick={start}
            style={{ marginBottom: 10 }}
          >
            {live ? "Stop audio ■" : "Play audio ▶"}
          </button>
          <Slider
            label="Response gain"
            value={gain}
            min={0.2}
            max={2}
            step={0.05}
            onChange={setGain}
            format={(n) => `${n.toFixed(2)}×`}
          />
          <Slider
            label="Smoothing"
            value={smooth}
            min={0}
            max={0.95}
            step={0.05}
            onChange={setSmooth}
          />
          <Toggle label="Mirror spectrum" value={mirror} onChange={setMirror} />
        </>
      }
    />
  );
}

/* ============================================================
   11 — CURSOR TRAIL
   ============================================================ */
const TRAIL = 18;

export function TrailBench() {
  const [count, setCount] = useState(14);
  const [size, setSize] = useState(16);
  const [decay, setDecay] = useState(0.34);
  const host = useRef<HTMLDivElement>(null);
  const dots = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const pts = Array.from({ length: TRAIL }, () => ({ x: 0, y: 0 }));
    let target = { x: 0, y: 0 };
    let raf = 0;

    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      target = { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const tick = () => {
      let prev = target;
      for (let i = 0; i < TRAIL; i++) {
        const p = pts[i];
        p.x += (prev.x - p.x) * (1 - decay);
        p.y += (prev.y - p.y) * (1 - decay);
        prev = p;
        const d = dots.current[i];
        if (!d) continue;
        const on = i < count;
        d.style.opacity = on ? String(1 - i / count) : "0";
        d.style.width = `${size * (1 - (i / count) * 0.7)}px`;
        d.style.height = d.style.width;
        d.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-50%)`;
      }
      raf = requestAnimationFrame(tick);
    };
    el.addEventListener("pointermove", move);
    raf = requestAnimationFrame(tick);
    return () => {
      el.removeEventListener("pointermove", move);
      cancelAnimationFrame(raf);
    };
  }, [count, size, decay]);

  return (
    <Bench
      effect={E("trail")}
      stage={
        <div className="tr-stage" ref={host}>
          <div
            style={{
              position: "absolute",
              inset: 0,
              backgroundImage: `url("${cover("trail-bench", 1200, 800)}")`,
              backgroundSize: "cover",
              opacity: 0.5,
            }}
          />
          {Array.from({ length: TRAIL }, (_, i) => (
            <div
              className="tr-dot"
              key={i}
              ref={(el) => {
                dots.current[i] = el;
              }}
            />
          ))}
          <div className="px-hint">move across the panel</div>
        </div>
      }
      controls={
        <>
          <Slider
            label="Trail length"
            value={count}
            min={3}
            max={TRAIL}
            step={1}
            onChange={setCount}
            format={(n) => `${n} dots`}
          />
          <Slider
            label="Dot size"
            value={size}
            min={6}
            max={40}
            step={1}
            onChange={setSize}
            format={(n) => `${n}px`}
          />
          <Slider
            label="Follow lag"
            value={decay}
            min={0.05}
            max={0.75}
            step={0.01}
            onChange={setDecay}
          />
        </>
      }
    />
  );
}

/* ============================================================
   12 — GRAIN & BLOOM
   ============================================================ */
export function GrainBench() {
  const [opacity, setOpacity] = useState(0.05);
  const [freq, setFreq] = useState(0.85);
  const [bloom, setBloom] = useState(0.4);
  const [side, setSide] = useState<"on" | "off">("on");

  const grain = `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="140" height="140"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="3"/></filter><rect width="100%" height="100%" filter="url(#n)" opacity=".7"/></svg>`
  )}`;

  return (
    <Bench
      effect={E("grain")}
      stage={
        <div style={{ position: "absolute", inset: 0, display: "flex" }}>
          <div
            style={{
              flex: 1,
              position: "relative",
              overflow: "hidden",
              background:
                "radial-gradient(circle at 60% 30%, #ff6a00, #8a5cff 55%, #08080a 100%)",
            }}
          >
            <div
              style={{
                position: "absolute",
                inset: 0,
                background:
                  "radial-gradient(circle at 60% 30%, rgba(255,255,255,.9), transparent 32%)",
                filter: `blur(${bloom * 60}px)`,
                opacity: bloom,
                mixBlendMode: "screen",
              }}
            />
            {side === "on" ? (
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  backgroundImage: `url("${grain}")`,
                  opacity,
                  pointerEvents: "none",
                }}
              />
            ) : null}
            <div
              style={{
                position: "absolute",
                left: 16,
                bottom: 14,
                fontSize: 10,
                letterSpacing: ".16em",
                textTransform: "uppercase",
                color: "rgba(255,255,255,.75)",
              }}
            >
              {side === "on" ? "grain on" : "grain off — see the banding"}
            </div>
          </div>
        </div>
      }
      controls={
        <>
          <Segment
            label="Comparison"
            value={side}
            onChange={setSide}
            options={[
              { value: "on", label: "Grain on" },
              { value: "off", label: "Grain off" },
            ]}
          />
          <Slider
            label="Grain opacity"
            value={opacity}
            min={0}
            max={0.2}
            step={0.005}
            onChange={setOpacity}
            format={(n) => `${(n * 100).toFixed(1)}%`}
          />
          <Slider
            label="Noise frequency"
            value={freq}
            min={0.2}
            max={1.6}
            step={0.05}
            onChange={setFreq}
          />
          <Slider
            label="Bloom"
            value={bloom}
            min={0}
            max={1}
            step={0.02}
            onChange={setBloom}
          />
        </>
      }
    />
  );
}
