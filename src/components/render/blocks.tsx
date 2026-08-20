"use client";
/* ============================================================
   Block renderers — one component per section type.
   The same components draw the builder preview and the published
   page, so what the artist sees while editing is the real thing.
   ============================================================ */
import { useRef, useState } from "react";
import type { Block, Site } from "@/lib/schema";
import { useParallax, useTilt } from "@/components/fx";

export type RenderMode = "live" | "editor";

export interface BlockViewProps<T extends Block = Block> {
  block: T;
  site: Site;
  mode: RenderMode;
}

const Head = ({ eyebrow, heading }: { eyebrow?: string; heading?: string }) => (
  <>
    {eyebrow ? <span className="yp-eyebrow">{eyebrow}</span> : null}
    {heading ? <h2 className="yp-h2">{heading}</h2> : null}
  </>
);

/* ---------------- HERO ---------------- */
export function HeroView({ block, site, mode }: BlockViewProps) {
  const p = block.props as import("@/lib/schema").HeroProps;
  const bg = useRef<HTMLDivElement>(null);
  useParallax(bg, block.fx.parallax);

  return (
    <div className="yp-block yp-hero" data-layout={p.layout} style={{ padding: 0 }}>
      <div
        ref={bg}
        className="yp-hero-bg"
        style={p.cover ? { backgroundImage: `url("${p.cover}")` } : undefined}
      />
      <div className="yp-hero-tint" />
      <div className="yp-hero-veil" />
      <div className="yp-hero-body">
        <div className="yp-inner">
          {p.layout === "portrait" && p.avatar ? (
            <div className="yp-avatar" style={{ backgroundImage: `url("${p.avatar}")` }} />
          ) : null}
          {p.role ? <span className="role">{p.role}</span> : null}
          <h1>{p.name || site.title}</h1>
          {p.tagline ? <p className="hero-tag">{p.tagline}</p> : null}
          {p.meta?.length ? (
            <div className="meta">
              {p.meta.filter(Boolean).map((m) => (
                <span key={m}>{m}</span>
              ))}
            </div>
          ) : null}
          <div className="ctas">
            {p.primaryLabel ? (
              <a
                className="yp-btn solid"
                href={mode === "editor" ? undefined : p.primaryHref}
                data-magnetic
              >
                {p.primaryLabel}
              </a>
            ) : null}
            {p.secondaryLabel ? (
              <a
                className="yp-btn"
                href={mode === "editor" ? undefined : p.secondaryHref}
                data-magnetic
              >
                {p.secondaryLabel}
              </a>
            ) : null}
          </div>
        </div>
      </div>
      {p.scrollCue ? (
        <div className="yp-scrollcue">
          <i />
          scroll
        </div>
      ) : null}
    </div>
  );
}

/* ---------------- TICKER ---------------- */
export function TickerView({ block }: BlockViewProps) {
  const p = block.props as import("@/lib/schema").TickerProps;
  const words = p.words.filter(Boolean);
  const doubled = [...words, ...words, ...words, ...words];
  return (
    <div className="yp-block yp-ticker">
      <div className="band" style={{ ["--tilt" as string]: `${p.tilt}deg` }}>
        <div className="inner" style={{ ["--speed" as string]: `${p.speed}s` }}>
          {doubled.map((w, i) => (
            <span key={`${w}-${i}`}>{w}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------------- ABOUT ---------------- */
export function AboutView({ block }: BlockViewProps) {
  const p = block.props as import("@/lib/schema").AboutProps;
  return (
    <div className="yp-block yp-about">
      <div className="yp-inner">
        <Head eyebrow={p.eyebrow} heading={p.heading} />
        <p>{p.body}</p>
        {p.facts?.length ? (
          <div className="facts">
            {p.facts.map((f) => (
              <div className="fact" key={f.label}>
                <b>{f.value}</b>
                <span>{f.label}</span>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* ---------------- MUSIC ---------------- */
export function MusicView({ block }: BlockViewProps) {
  const p = block.props as import("@/lib/schema").MusicProps;
  const card = useRef<HTMLDivElement>(null);
  useTilt(card, block.fx.tilt);

  return (
    <div className="yp-block yp-music">
      <div className="yp-inner">
        <Head eyebrow={p.eyebrow} heading={p.heading} />
        <div style={{ perspective: 1100 }}>
          <div className="featured yp-tilt" ref={card}>
            <div
              className="art"
              style={p.featuredArt ? { backgroundImage: `url("${p.featuredArt}")` } : undefined}
            >
              <div className="play">▶</div>
            </div>
            <div className="info">
              <div>
                <b>{p.featuredTitle}</b>
                <span>{p.featuredMeta}</span>
              </div>
              <span className="yp-btn" data-magnetic style={{ padding: "10px 14px" }}>
                Play
              </span>
            </div>
          </div>
        </div>
        {p.embedUrl ? (
          <div className="yp-embed">
            <iframe
              src={p.embedUrl}
              height={152}
              loading="lazy"
              title="Featured player"
              allow="autoplay; clipboard-write; encrypted-media; picture-in-picture"
            />
          </div>
        ) : null}
        {p.tracks?.length ? (
          <div className="yp-tracks" style={{ marginTop: 12 }}>
            {p.tracks.map((t, i) => (
              <div className="yp-track" key={`${t.title}-${i}`}>
                <span className="n">{String(i + 1).padStart(2, "0")}</span>
                <div className="t">
                  <b>{t.title}</b>
                  <span>{t.meta}</span>
                </div>
                <span className="d">{t.length}</span>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* ---------------- EVENTS ---------------- */
export function EventsView({ block, mode }: BlockViewProps) {
  const p = block.props as import("@/lib/schema").EventsProps;
  return (
    <div className="yp-block yp-events-wrap">
      <div className="yp-inner">
        <Head eyebrow={p.eyebrow} heading={p.heading} />
        <div className="yp-events">
          {p.items.map((e, i) => (
            <a
              className="yp-event"
              key={`${e.title}-${i}`}
              href={mode === "editor" ? undefined : e.href}
              data-soldout={e.soldOut}
            >
              <div className="date">
                <b>{e.day}</b>
                <span>{e.month}</span>
              </div>
              <div className="rule" />
              <div className="info">
                <b>
                  {e.title}
                  {i === 0 ? <em className="next-chip">next</em> : null}
                </b>
                <span>{e.place}</span>
              </div>
              <span className="go">{e.soldOut ? "Sold out" : "Tickets"}</span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------------- GALLERY ---------------- */
export function GalleryView({ block }: BlockViewProps) {
  const p = block.props as import("@/lib/schema").GalleryProps;
  return (
    <div className="yp-block yp-gallery">
      <div className="yp-inner">
        <Head eyebrow={p.eyebrow} heading={p.heading} />
        <div className={p.layout === "strip" ? "yp-strip" : "yp-gal"}>
          {p.images.filter(Boolean).map((src, i) => (
            <div className="g" key={i} style={{ backgroundImage: `url("${src}")` }} />
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------------- VIDEO ---------------- */
export function VideoView({ block }: BlockViewProps) {
  const p = block.props as import("@/lib/schema").VideoProps;
  return (
    <div className="yp-block yp-video-wrap">
      <div className="yp-inner">
        <Head eyebrow={p.eyebrow} heading={p.heading} />
        <div className="yp-video">
          {p.embedUrl ? (
            <iframe
              src={p.embedUrl}
              title="Video"
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <div
              className="ph"
              style={p.poster ? { backgroundImage: `url("${p.poster}")` } : undefined}
            >
              <span
                style={{
                  padding: "12px 18px",
                  borderRadius: 999,
                  background: "rgba(8,8,12,.6)",
                  backdropFilter: "blur(10px)",
                  border: "1px solid rgba(255,255,255,.2)",
                  color: "#fff",
                  fontSize: 12,
                  letterSpacing: ".12em",
                }}
              >
                ▶ PASTE A YOUTUBE OR VIMEO LINK
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------- LINKS ---------------- */
export function LinksView({ block, mode }: BlockViewProps) {
  const p = block.props as import("@/lib/schema").LinksProps;
  return (
    <div className="yp-block yp-links-wrap">
      <div className="yp-inner">
        <Head eyebrow={p.eyebrow} heading={p.heading} />
        <div className="yp-links">
          {p.items.map((l, i) => (
            <a
              className="yp-link"
              key={`${l.label}-${i}`}
              href={mode === "editor" ? undefined : l.href}
              data-magnetic
            >
              <span className="ic">{l.icon}</span>
              <b>{l.label}</b>
              <span className="ar">↗</span>
            </a>
          ))}
        </div>
        {p.socials?.length ? (
          <div className="yp-social">
            {p.socials.map((s, i) => (
              <a key={i} href={mode === "editor" ? undefined : s.href}>
                {s.icon}
              </a>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* ---------------- BOOKING ---------------- */
export function BookingView({ block, site, mode }: BlockViewProps) {
  const p = block.props as import("@/lib/schema").BookingProps;
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (mode === "editor") {
      setState("sent");
      window.setTimeout(() => setState("idle"), 2600);
      return;
    }
    const form = new FormData(e.currentTarget);
    setState("sending");
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          siteId: site.id,
          siteSlug: site.slug,
          name: form.get("name"),
          email: form.get("email"),
          date: form.get("date"),
          city: form.get("city"),
          budget: form.get("budget") ?? "",
          eventType: form.get("eventType") ?? "",
          message: form.get("message"),
        }),
      });
      setState(res.ok ? "sent" : "error");
    } catch {
      setState("error");
    }
  }

  return (
    <div className="yp-block" id="booking">
      <div className="yp-inner">
        <div className="yp-booking">
          {state === "sent" ? (
            <div className="yp-sent">
              <div className="m">✓</div>
              <b>Enquiry received</b>
              <p>
                {mode === "editor"
                  ? "In the live page this lands in your booking inbox."
                  : "It landed in the artist's booking inbox. Expect a reply within 24 hours."}
              </p>
            </div>
          ) : (
            <>
              <h3>{p.heading}</h3>
              <p className="sub">{p.sub}</p>
              <form className="yp-form" onSubmit={submit}>
                <div className="two">
                  <input name="name" placeholder="Your name / promoter" required />
                  <input name="email" type="email" placeholder="Email" required />
                </div>
                <div className="two">
                  <input name="date" type="date" required aria-label="Event date" />
                  <input name="city" placeholder="City / venue" required />
                </div>
                {(p.askBudget || p.askEventType) && (
                  <div className="two">
                    {p.askEventType ? (
                      <select name="eventType" defaultValue="">
                        <option value="" disabled>
                          Event type
                        </option>
                        <option>Club night</option>
                        <option>Festival</option>
                        <option>Private event</option>
                        <option>Corporate</option>
                        <option>Wedding</option>
                      </select>
                    ) : null}
                    {p.askBudget ? (
                      <select name="budget" defaultValue="">
                        <option value="" disabled>
                          Budget range
                        </option>
                        <option>under €300</option>
                        <option>€300–600</option>
                        <option>€600–900</option>
                        <option>€900–1.500</option>
                        <option>€1.500+</option>
                      </select>
                    ) : null}
                  </div>
                )}
                <textarea
                  name="message"
                  placeholder="Set time, room size, anything I should know…"
                />
                <button
                  className="yp-btn solid wide"
                  disabled={state === "sending"}
                  data-magnetic
                >
                  {state === "sending" ? "Sending…" : p.submitLabel}
                </button>
                {state === "error" ? (
                  <span className="fine" style={{ color: "var(--red)" }}>
                    Something went wrong. Try again, or use WhatsApp below.
                  </span>
                ) : (
                  <span className="fine">
                    No spam, no lists. Only the artist reads this.
                  </span>
                )}
                {p.whatsapp ? (
                  <a
                    className="yp-btn wide"
                    href={mode === "editor" ? undefined : `https://wa.me/${p.whatsapp.replace(/\D/g, "")}`}
                  >
                    Or message on WhatsApp
                  </a>
                ) : null}
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------- MERCH ---------------- */
export function MerchView({ block, mode }: BlockViewProps) {
  const p = block.props as import("@/lib/schema").MerchProps;
  return (
    <div className="yp-block yp-merch-wrap">
      <div className="yp-inner">
        <Head eyebrow={p.eyebrow} heading={p.heading} />
        <div className="yp-merch">
          {p.items.map((it, i) => (
            <article className="yp-item" key={`${it.title}-${i}`}>
              <div
                className="im"
                style={it.image ? { backgroundImage: `url("${it.image}")` } : undefined}
              />
              <div className="bd">
                <b>{it.title}</b>
                <span className="pr">{it.price}</span>
                <span>{it.note}</span>
              </div>
              <a
                className="yp-btn"
                href={mode === "editor" ? undefined : it.href}
                data-magnetic
              >
                Get it
              </a>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------------- QUOTES ---------------- */
export function QuotesView({ block }: BlockViewProps) {
  const p = block.props as import("@/lib/schema").QuotesProps;
  return (
    <div className="yp-block yp-quotes-wrap">
      <div className="yp-inner">
        <Head eyebrow={p.eyebrow} heading={p.heading} />
        <div className="yp-quotes">
          {p.items.map((q, i) => (
            <blockquote className="yp-quote" key={i}>
              {q.stars ? (
                <div className="stars">{"★".repeat(Math.max(1, Math.min(5, q.stars)))}</div>
              ) : null}
              <p>“{q.text}”</p>
              <div className="by">
                <span className="av" />
                <div>
                  <b>{q.author}</b>
                  <span>{q.role}</span>
                </div>
              </div>
            </blockquote>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------------- registry ---------------- */
export const VIEWS: Record<Block["type"], (p: BlockViewProps) => React.ReactElement> = {
  hero: HeroView,
  ticker: TickerView,
  about: AboutView,
  music: MusicView,
  events: EventsView,
  gallery: GalleryView,
  video: VideoView,
  links: LinksView,
  booking: BookingView,
  merch: MerchView,
  quotes: QuotesView,
};
