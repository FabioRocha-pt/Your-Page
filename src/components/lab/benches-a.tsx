"use client";
/* ============================================================
   Motion Lab benches 01–06
   Each bench is a self-contained playable demo: the controls drive
   real inline styles, not a video of an effect.
   ============================================================ */
import { useEffect, useRef, useState } from "react";
import { getEffect } from "@/lib/effects";
import { cover } from "@/lib/art";
import { Bench, Segment, Slider, Toggle } from "./controls";
import { TOOLS } from "@/components/marketing";

const E = (id: string) => getEffect(id)!;

/* ============================================================
   01 — PARALLAX
   A scrollable stage with four layers on independent multipliers.
   ============================================================ */
export function ParallaxBench() {
  const [depth, setDepth] = useState(0.28);
  const [layers, setLayers] = useState(4);
  const [invert, setInvert] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const [t, setT] = useState(0);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    let raf = 0;
    const read = () => {
      raf = 0;
      setT(el.scrollTop);
    };
    const h = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    el.addEventListener("scroll", h, { passive: true });
    // start part-way in so the effect is visible without scrolling
    el.scrollTop = 120;
    read();
    return () => {
      el.removeEventListener("scroll", h);
      cancelAnimationFrame(raf);
    };
  }, []);

  const dir = invert ? -1 : 1;
  const mv = (mult: number) => `translate3d(0,${(-t * depth * mult * dir).toFixed(1)}px,0)`;

  return (
    <Bench
      effect={E("parallax")}
      scrolly
      stage={
        <div ref={scroller} style={{ height: "100%", overflowY: "auto" }}>
          <div style={{ height: 1100, position: "relative" }}>
            <div
              style={{
                position: "sticky",
                top: 0,
                height: 480,
                overflow: "hidden",
                background: "#06060a",
              }}
            >
              <div className="px-scene">
                <div className="px-layer px-l1" style={{ transform: mv(0.25) }} />
                {layers > 3 ? (
                  <div className="px-sun" style={{ transform: mv(0.55) }} />
                ) : null}
                <div
                  className="px-title"
                  style={{ transform: mv(0.95) }}
                >
                  AFTERDARK
                </div>
                {layers > 2 ? (
                  <div className="px-ridge b" style={{ transform: mv(1.5) }} />
                ) : null}
                <div className="px-ridge" style={{ transform: mv(2.3) }} />
                <div className="px-grain" />
                <div className="px-hint">scroll inside this panel</div>
              </div>
            </div>
            <div
              style={{
                padding: "40px 30px 60px",
                color: "var(--muted)",
                fontSize: 13,
                lineHeight: 1.8,
              }}
            >
              <b style={{ color: "var(--text)", fontSize: 17, letterSpacing: "-.03em" }}>
                Layer multipliers
              </b>
              <p style={{ marginTop: 10 }}>
                Ground 0.25 · glow 0.55 · title 0.95 · ridge 1.5 · foreground 2.3.
                Multiplying one strength value keeps the layers in proportion, so a
                single slider retunes the whole scene without breaking the depth
                order.
              </p>
              <p style={{ marginTop: 14 }}>
                On a published page the hero background sits at the low end and the
                headline near 1.0 — enough to feel three-dimensional on a phone
                without the text ever leaving its safe area.
              </p>
            </div>
          </div>
        </div>
      }
      controls={
        <>
          <Slider
            label="Depth strength"
            value={depth}
            min={0}
            max={0.6}
            step={0.01}
            onChange={setDepth}
          />
          <Slider
            label="Active layers"
            value={layers}
            min={2}
            max={4}
            step={1}
            onChange={setLayers}
            format={(n) => `${n}`}
          />
          <Toggle label="Invert direction" value={invert} onChange={setInvert} />
        </>
      }
    />
  );
}

/* ============================================================
   02 — TILT
   ============================================================ */
export function TiltBench() {
  const [max, setMax] = useState(14);
  const [glare, setGlare] = useState(0.3);
  const [persp, setPersp] = useState(900);
  const [float, setFloat] = useState(true);
  const card = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = card.current;
    if (!el) return;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = `rotateY(${(x * max).toFixed(2)}deg) rotateX(${(-y * max).toFixed(2)}deg)`;
      el.style.setProperty("--gx", `${50 + x * 110}%`);
      el.style.setProperty("--gy", `${50 + y * 110}%`);
    };
    const out = () => {
      el.style.transform = "";
      el.style.setProperty("--gx", "50%");
      el.style.setProperty("--gy", "50%");
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", out);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", out);
    };
  }, [max]);

  return (
    <Bench
      effect={E("tilt")}
      stage={
        <div className="tilt-wrap" style={{ ["--persp" as string]: `${persp}px` }}>
          <div
            className="tilt-card"
            ref={card}
            style={{ ["--glare" as string]: glare }}
          >
            <div
              style={{
                position: "absolute",
                inset: 0,
                backgroundImage: `url("${cover("tilt-bench")}")`,
                backgroundSize: "cover",
                backgroundPosition: "center",
              }}
            />
            <div className="demo-scrim" />
            <div className="demo-copy" style={{ transform: float ? "translateZ(50px)" : undefined }}>
              <span>Featured set</span>
              <b>Boiler Room</b>
              <span style={{ letterSpacing: 0, textTransform: "none" }}>
                Praia · 74 min
              </span>
            </div>
            {float ? (
              <div
                className="tilt-float"
                style={{
                  top: 18,
                  right: 18,
                  padding: "8px 12px",
                  borderRadius: 999,
                  background: "rgba(10,10,14,.55)",
                  backdropFilter: "blur(10px)",
                  border: "1px solid rgba(255,255,255,.18)",
                  fontSize: 10,
                  letterSpacing: ".14em",
                  color: "#fff",
                }}
              >
                NEW
              </div>
            ) : null}
            <div className="tilt-glare" />
          </div>
        </div>
      }
      controls={
        <>
          <Slider
            label="Max rotation"
            value={max}
            min={0}
            max={26}
            step={1}
            onChange={setMax}
            format={(n) => `${n}°`}
          />
          <Slider
            label="Specular strength"
            value={glare}
            min={0}
            max={0.7}
            step={0.02}
            onChange={setGlare}
          />
          <Slider
            label="Perspective"
            value={persp}
            min={400}
            max={2000}
            step={50}
            onChange={setPersp}
            format={(n) => `${n}px`}
          />
          <Toggle label="Lift badge on Z" value={float} onChange={setFloat} />
        </>
      }
    />
  );
}

/* ============================================================
   03 — REVEAL
   ============================================================ */
const REVEAL_ROWS = [
  { t: "Kriol Sessions", s: "14 Sep · Praia" },
  { t: "Warehouse 07", s: "27 Sep · Mindelo" },
  { t: "Atlântico Festival", s: "11 Oct · Sal" },
  { t: "Closing — Terraço", s: "02 Nov · Praia" },
  { t: "Studio week", s: "18 Nov · Lisbon" },
  { t: "NYE — Main room", s: "31 Dec · Praia" },
];

export function RevealBench() {
  const [variant, setVariant] = useState<"rise" | "fade" | "mask" | "scale" | "blur">(
    "mask"
  );
  const [dist, setDist] = useState(30);
  const [stagger, setStagger] = useState(90);
  const [nonce, setNonce] = useState(0);
  const scroller = useRef<HTMLDivElement>(null);

  const replay = () => {
    setNonce((n) => n + 1);
    scroller.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <Bench
      effect={E("reveal")}
      scrolly
      stage={
        <div ref={scroller} style={{ height: "100%", overflowY: "auto" }}>
          <div
            style={{
              padding: "26px 30px",
              fontSize: 11,
              letterSpacing: ".14em",
              textTransform: "uppercase",
              color: "var(--muted)",
              borderBottom: "1px solid var(--line)",
              position: "sticky",
              top: 0,
              background: "var(--surface2)",
              zIndex: 2,
            }}
          >
            scroll down — rows arrive one by one
          </div>
          <div className="rev-track" key={`${variant}-${dist}-${stagger}-${nonce}`}>
            {REVEAL_ROWS.map((r, i) => (
              <RevealRow
                key={r.t}
                index={i}
                variant={variant}
                dist={dist}
                delay={i * stagger}
                title={r.t}
                sub={r.s}
              />
            ))}
          </div>
        </div>
      }
      controls={
        <>
          <Segment
            label="Character"
            value={variant}
            onChange={setVariant}
            options={[
              { value: "rise", label: "Rise" },
              { value: "fade", label: "Fade" },
              { value: "mask", label: "Mask" },
              { value: "scale", label: "Scale" },
              { value: "blur", label: "Blur" },
            ]}
          />
          <Slider
            label="Travel distance"
            value={dist}
            min={0}
            max={80}
            step={2}
            onChange={setDist}
            format={(n) => `${n}px`}
          />
          <Slider
            label="Stagger"
            value={stagger}
            min={0}
            max={220}
            step={10}
            onChange={setStagger}
            format={(n) => `${n}ms`}
          />
          <button className="btn sm block" onClick={replay} style={{ marginTop: 12 }}>
            Replay ↻
          </button>
        </>
      }
    />
  );
}

function RevealRow({
  index,
  variant,
  dist,
  delay,
  title,
  sub,
}: {
  index: number;
  variant: string;
  dist: number;
  delay: number;
  title: string;
  sub: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es) {
          if (!e.isIntersecting) continue;
          io.unobserve(e.target);
          window.setTimeout(() => setInView(true), delay);
        }
      },
      { threshold: 0.3 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [delay]);

  return (
    <div
      ref={ref}
      className="yp-reveal rev-item"
      data-variant={variant}
      data-in={inView}
      style={{ ["--dist" as string]: `${dist}px` }}
    >
      <div className="n">{String(index + 1).padStart(2, "0")}</div>
      <div>
        <b>{title}</b>
        <span>{sub}</span>
      </div>
    </div>
  );
}

/* ============================================================
   04 — GLASS DECK
   ============================================================ */
const DECK_CARD_W = 190;

export function DeckBench() {
  const [spread, setSpread] = useState(120);
  const [rotate, setRotate] = useState(8);
  const [lift, setLift] = useState(30);
  const [open, setOpen] = useState(true);
  const stage = useRef<HTMLDivElement>(null);
  const [stageW, setStageW] = useState(0);
  /* A fanned deck needs room per card. Rather than cram five into a narrow
     stage, show as many as read cleanly at this width. */
  const count = stageW === 0 || stageW > 820 ? 5 : stageW > 640 ? 4 : 3;
  const cards = TOOLS.slice(0, count);
  const mid = (cards.length - 1) / 2;

  /* The slider is the artist's intent; this is what actually fits. Without the
     clamp the outermost cards slide out of the stage entirely. */
  const fits = stageW
    ? Math.max(24, (stageW - DECK_CARD_W - 16) / (cards.length - 1))
    : spread;
  const applied = Math.min(spread, fits);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setStageW(e.contentRect.width));
    ro.observe(el);
    setStageW(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  return (
    <Bench
      effect={E("deck")}
      stage={
        <div
          ref={stage}
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            perspective: 1400,
            overflow: "hidden",
          }}
          onPointerEnter={() => setOpen(true)}
        >
          {cards.map((c, i) => {
            const off = i - mid;
            const x = open ? off * applied : off * 14;
            const rot = open ? off * (rotate / 2) : off * 3;
            const y = open ? -Math.abs(off) * (lift / 3) : 0;
            return (
              <div
                key={c.title}
                className="tool-card"
                style={{
                  position: "absolute",
                  left: "50%",
                  top: "50%",
                  width: DECK_CARD_W,
                  height: 268,
                  padding: 18,
                  borderRadius: 24,
                  zIndex: i,
                  transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) rotate(${rot}deg)`,
                  transition: "transform .6s cubic-bezier(.18,.85,.22,1)",
                }}
              >
                <div className="card-top">
                  <div className="ico" style={{ width: 34, height: 34, fontSize: 14 }}>
                    {c.icon}
                  </div>
                  <span>{String(i + 1).padStart(2, "0")}</span>
                </div>
                <div className="card-copy" style={{ left: 18, right: 18, bottom: 18 }}>
                  <small>{c.kicker}</small>
                  <h3 style={{ fontSize: 21, margin: "7px 0 8px" }}>{c.title}</h3>
                  <p style={{ fontSize: 11, maxWidth: 150 }}>
                    {c.body.slice(0, 62)}…
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      }
      controls={
        <>
          <Slider
            label="Fan spread"
            value={spread}
            min={20}
            max={220}
            step={5}
            onChange={setSpread}
            format={(n) => (n > fits ? `${Math.round(fits)}px (max here)` : `${n}px`)}
          />
          <Slider
            label="Card rotation"
            value={rotate}
            min={0}
            max={24}
            step={1}
            onChange={setRotate}
            format={(n) => `${n}°`}
          />
          <Slider
            label="Arc lift"
            value={lift}
            min={0}
            max={90}
            step={3}
            onChange={setLift}
            format={(n) => `${n}px`}
          />
          <Toggle label="Deck open" value={open} onChange={setOpen} />
        </>
      }
    />
  );
}

/* ============================================================
   05 — TICKER
   ============================================================ */
export function TickerBench() {
  const [speed, setSpeed] = useState(22);
  const [tilt, setTilt] = useState(-1.3);
  const [gap, setGap] = useState(32);
  const [mode, setMode] = useState<"words" | "covers">("words");
  const words = ["Live sets", "Residencies", "Festivals", "Studio", "Bookings open"];
  const covers = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => cover(`mq-${i}`, 300, 300));

  return (
    <Bench
      effect={E("ticker")}
      stage={
        <div className="mq-bench">
          <div className="mq-band" style={{ transform: `rotate(${tilt}deg)` }}>
            {mode === "words" ? (
              <div
                className="mq-inner"
                style={{ animation: `yp-scroll ${speed}s linear infinite`, gap }}
              >
                {[...words, ...words, ...words, ...words].map((w, i) => (
                  <span key={i}>
                    {w} <span className="dot">✦</span>
                  </span>
                ))}
              </div>
            ) : (
              <div
                className="mq-covers"
                style={{ animation: `yp-scroll ${speed}s linear infinite`, gap: gap / 2 }}
              >
                {[...covers, ...covers].map((c, i) => (
                  <div
                    className="mq-cover"
                    key={i}
                    style={{ backgroundImage: `url("${c}")` }}
                  />
                ))}
              </div>
            )}
          </div>
          <div
            className="mq-band"
            style={{ transform: `rotate(${-tilt}deg)`, opacity: 0.55 }}
          >
            <div
              className="mq-inner"
              style={{
                animation: `yp-scroll ${speed * 1.4}s linear infinite reverse`,
                gap,
              }}
            >
              {[...words, ...words, ...words, ...words].reverse().map((w, i) => (
                <span key={i}>
                  {w} <span className="dot">✦</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      }
      controls={
        <>
          <Segment
            label="Content"
            value={mode}
            onChange={setMode}
            options={[
              { value: "words", label: "Words" },
              { value: "covers", label: "Artwork" },
            ]}
          />
          <Slider
            label="Loop duration"
            value={speed}
            min={6}
            max={60}
            step={1}
            onChange={setSpeed}
            format={(n) => `${n}s`}
          />
          <Slider
            label="Band tilt"
            value={tilt}
            min={-6}
            max={6}
            step={0.1}
            onChange={setTilt}
            format={(n) => `${n.toFixed(1)}°`}
          />
          <Slider
            label="Item gap"
            value={gap}
            min={10}
            max={90}
            step={2}
            onChange={setGap}
            format={(n) => `${n}px`}
          />
        </>
      }
    />
  );
}

/* ============================================================
   06 — SPOTLIGHT
   ============================================================ */
export function SpotlightBench() {
  const [radius, setRadius] = useState(220);
  const [intensity, setIntensity] = useState(0.38);
  const [follow, setFollow] = useState(true);
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el || !follow) return;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--x", `${e.clientX - r.left}px`);
      el.style.setProperty("--y", `${e.clientY - r.top}px`);
    };
    el.addEventListener("pointermove", move);
    return () => el.removeEventListener("pointermove", move);
  }, [follow]);

  const cells = [
    "Kriol Sessions",
    "Warehouse 07",
    "Atlântico Fest",
    "Terraço closing",
    "Studio week",
    "NYE main room",
    "Spotify",
    "SoundCloud",
    "Press kit",
  ];

  return (
    <Bench
      effect={E("spotlight")}
      stage={
        <div
          ref={host}
          style={{
            position: "absolute",
            inset: 0,
            ["--r" as string]: `${radius}px`,
            ["--i" as string]: intensity,
            ["--x" as string]: "50%",
            ["--y" as string]: "50%",
          }}
        >
          <div className="spot-grid">
            {cells.map((c, i) => (
              <div className="spot-cell" key={c}>
                <b style={{ display: "block", color: "var(--text)", fontSize: 13 }}>
                  {c}
                </b>
                <span>{i < 6 ? "Event" : "Link"}</span>
              </div>
            ))}
          </div>
          <div className="spot-mask" />
          <div className="px-hint">move the pointer across the grid</div>
        </div>
      }
      controls={
        <>
          <Slider
            label="Light radius"
            value={radius}
            min={80}
            max={480}
            step={10}
            onChange={setRadius}
            format={(n) => `${n}px`}
          />
          <Slider
            label="Intensity"
            value={intensity}
            min={0}
            max={0.8}
            step={0.02}
            onChange={setIntensity}
          />
          <Toggle label="Follow pointer" value={follow} onChange={setFollow} />
        </>
      }
    />
  );
}
