"use client";
/* ============================================================
   Landing-page pieces. The hero showcase, the tilted ticker and
   the glass tool deck are the three signature moments of the brand;
   they are rebuilt here as components so every page can reuse them.
   ============================================================ */
import Link from "next/link";
import { useEffect, useRef } from "react";
import { useParallax, useReveal, useTilt } from "./fx";

/* ---------- reveal-on-scroll wrapper ---------- */
export function Reveal({
  children,
  variant = "rise",
  delay = 0,
  className = "",
  as: Tag = "div",
}: {
  children: React.ReactNode;
  variant?: "rise" | "fade" | "mask" | "scale" | "blur";
  delay?: number;
  className?: string;
  as?: "div" | "section" | "article" | "li";
}) {
  const { ref, props } = useReveal<HTMLDivElement>(true, delay);
  return (
    <Tag
      ref={ref as never}
      className={`yp-reveal ${className}`}
      data-variant={variant}
      {...props}
    >
      {children}
    </Tag>
  );
}

/* ---------- glows that drift on scroll ---------- */
function Glow({ className, strength }: { className: string; strength: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useParallax(ref, strength);
  return <div ref={ref} className={`glow ${className}`} aria-hidden />;
}

/* ---------- hero showcase: three stacked panels ---------- */
export function HeroShowcase() {
  const stage = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const s = stage.current;
    const m = main.current;
    if (!s || !m || !window.matchMedia("(pointer:fine)").matches) return;
    const move = (e: PointerEvent) => {
      const r = s.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      m.style.transform = `rotateY(${x * 9 - 7}deg) rotateX(${y * -7 + 3}deg) translate3d(${x * 8}px,${y * 7}px,0)`;
    };
    const out = () => {
      m.style.transform = "rotateY(-9deg) rotateX(3deg)";
    };
    s.addEventListener("pointermove", move);
    s.addEventListener("pointerleave", out);
    return () => {
      s.removeEventListener("pointermove", move);
      s.removeEventListener("pointerleave", out);
    };
  }, []);

  return (
    <div className="showcase" ref={stage}>
      <div className="panel main" ref={main}>
        <img src="/shots/main.webp" alt="A published YourPage artist page" />
      </div>
      <div className="panel small1">
        <img src="/shots/small1.webp" alt="Template preview" />
      </div>
      <div className="panel small2">
        <img src="/shots/small2.webp" alt="Template preview" />
      </div>
      <div className="floating f1">
        <b>Mobile</b>
        <span>built for the first screen</span>
      </div>
      <div className="floating f2">
        <b>Motion</b>
        <span>parallax + interactions</span>
      </div>
    </div>
  );
}

export function HeroGlows() {
  return (
    <>
      <Glow className="g1" strength={0.06} />
      <Glow className="g2" strength={-0.035} />
    </>
  );
}

/* ---------- tilted ticker ---------- */
export function Ticker({
  words = [
    "DJs",
    "Artists",
    "Clubs",
    "Events",
    "Venues",
    "Booking",
    "Tickets",
    "Mobile First",
  ],
  label = "YourPage ecosystem",
}: {
  words?: string[];
  label?: string;
}) {
  const doubled = [...words, ...words];
  return (
    <div className="marquee-space" aria-label={label}>
      <div className="marquee-band">
        <div className="marquee">
          <div className="track">
            {doubled.map((w, i) => (
              <span key={`${w}-${i}`}>{w}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- glass tool deck ---------- */
export interface Tool {
  kicker: string;
  title: string;
  body: string;
  icon: string;
  more: string[];
}

export const TOOLS: Tool[] = [
  {
    kicker: "BUILD",
    title: "Visual editor",
    body: "Edit identity, biography, colors, cover, sections and calls-to-action without touching code.",
    icon: "✦",
    more: ["Live preview", "Theme controls", "Section manager"],
  },
  {
    kicker: "PLAY",
    title: "Music & media",
    body: "Feature sets, Spotify, SoundCloud, Mixcloud, YouTube, galleries and videos.",
    icon: "▶",
    more: ["Featured set", "Video embeds", "Media gallery"],
  },
  {
    kicker: "SHOW",
    title: "Events",
    body: "Put the next event first, manage dates and connect every show to tickets or venues.",
    icon: "◇",
    more: ["Upcoming dates", "Venue links", "Ticket CTA"],
  },
  {
    kicker: "CONVERT",
    title: "Booking",
    body: "Receive serious enquiries with date, location, budget, event type and direct contact details.",
    icon: "⌁",
    more: ["Lead inbox", "WhatsApp CTA", "Status tracking"],
  },
  {
    kicker: "LISTEN",
    title: "Feedback inbox",
    body: "Receive messages and feedback from fans, promoters and clients inside the backoffice.",
    icon: "◌",
    more: ["Private feedback", "Replies", "Audience notes"],
  },
  {
    kicker: "LEARN",
    title: "Insights",
    body: "Understand visits, clicks, booking interest and the content generating interaction.",
    icon: "↗",
    more: ["Page views", "Top actions", "Conversion signals"],
  },
];

export function ToolDeck() {
  const deck = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = deck.current;
    if (!host) return;
    const cards = Array.from(host.querySelectorAll<HTMLElement>(".tool-card"));
    const move = (e: PointerEvent) => {
      const card = (e.currentTarget as HTMLElement) ?? null;
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${((e.clientX - r.left) / r.width) * 100}%`);
      card.style.setProperty("--my", `${((e.clientY - r.top) / r.height) * 100}%`);
    };
    const out = (e: PointerEvent) => {
      const card = e.currentTarget as HTMLElement;
      card.style.setProperty("--mx", "50%");
      card.style.setProperty("--my", "50%");
    };
    cards.forEach((c) => {
      c.addEventListener("pointermove", move as EventListener);
      c.addEventListener("pointerleave", out as EventListener);
    });
    return () =>
      cards.forEach((c) => {
        c.removeEventListener("pointermove", move as EventListener);
        c.removeEventListener("pointerleave", out as EventListener);
      });
  }, []);

  return (
    <>
      <div className="deck-intro">
        <span>Hover the deck to reveal the toolkit</span>
        <span className="deck-line" />
        <span>01 — 0{TOOLS.length}</span>
      </div>
      <div className="feature-deck" ref={deck} aria-label="YourPage core tools">
        <div className="deck-blob blob-a" />
        <div className="deck-blob blob-b" />
        <div className="deck-blob blob-c" />
        {TOOLS.map((t, i) => (
          <article className={`tool-card card-${i + 1}`} key={t.title}>
            <div className="card-top">
              <div className="ico">{t.icon}</div>
              <span>0{i + 1}</span>
            </div>
            <div className="card-copy">
              <small>{t.kicker}</small>
              <h3>{t.title}</h3>
              <p>{t.body}</p>
              <div className="card-more">
                {t.more.map((m) => (
                  <b key={m}>{m}</b>
                ))}
              </div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

/* ---------- a tiltable template card, used on /templates ---------- */
export function TiltCard({
  children,
  max = 8,
  className = "",
}: {
  children: React.ReactNode;
  max?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useTilt(ref, max);
  return (
    <div style={{ perspective: 1100 }} className={className}>
      <div ref={ref} className="yp-tilt">
        {children}
      </div>
    </div>
  );
}

/* ---------- section heading ---------- */
export function SectionHead({
  eyebrow,
  title,
  copy,
  action,
}: {
  eyebrow: string;
  title: React.ReactNode;
  copy?: React.ReactNode;
  action?: { href: string; label: string };
}) {
  return (
    <div className="section-head">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h2>{title}</h2>
      </div>
      <div>
        {copy ? <p>{copy}</p> : null}
        {action ? (
          <Link className="btn" href={action.href} style={{ marginTop: 18 }}>
            {action.label} ↗
          </Link>
        ) : null}
      </div>
    </div>
  );
}
