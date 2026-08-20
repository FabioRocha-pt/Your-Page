import Link from "next/link";
import { Grain, SiteFooter } from "@/components/chrome";
import { Nav } from "@/components/chrome-server";
import {
  HeroGlows,
  HeroShowcase,
  Reveal,
  SectionHead,
  Ticker,
  ToolDeck,
} from "@/components/marketing";
import { PricingCards } from "@/components/pricing";
import { TEMPLATES } from "@/lib/templates";
import { EFFECTS } from "@/lib/effects";

const SHOT_CLASS = ["s1", "s2", "s3", "s4", "s5"];

export default function Home() {
  return (
    <>
      <Grain />
      <Nav />
      <main id="top">
        {/* ---------------- hero ---------------- */}
        <section className="hero">
          <HeroGlows />
          <div className="shell hero-grid">
            <div>
              <div className="eyebrow">Website builder for the culture</div>
              <h1>
                Your stage.
                <br />
                <span className="gradient">Your page.</span>
              </h1>
              <p className="lead">
                Build a high-impact mobile page with motion, music, events, booking
                and the tools your audience actually uses.
              </p>
              <div className="hero-ctas">
                <Link className="btn primary" href="/start">
                  Create your page ↗
                </Link>
                <Link className="btn" href="/examples">
                  Try the Motion Lab ↓
                </Link>
              </div>
              <div className="micro" style={{ marginTop: 16 }}>
                Start with DJs · Next: clubs, venues, tickets &amp; reservations
              </div>
            </div>
            <HeroShowcase />
          </div>
        </section>

        <Ticker />

        {/* ---------------- how the builder works ---------------- */}
        <section className="band">
          <div className="shell">
            <SectionHead
              eyebrow="The page builder"
              title={
                <>
                  Four steps from nothing
                  <br />
                  to a page that gets you booked.
                </>
              }
              copy="No blank canvas, no code, no design decisions you are not equipped to make. Pick a direction, pour in your content, tune the motion, publish."
              action={{ href: "/start", label: "Start building" }}
            />
            <div className="build-row">
              {[
                {
                  n: "01",
                  status: "PICK",
                  h: "Choose a direction",
                  p: "Five visually distinct templates, each with its own motion character. Every one is complete on the first screen — nothing to arrange.",
                },
                {
                  n: "02",
                  status: "FILL",
                  h: "Drop in your world",
                  p: "Name, bio, cover, sets, dates, links. Sections drag into any order and hide without being deleted.",
                },
                {
                  n: "03",
                  status: "TUNE",
                  h: "Dial the motion",
                  p: "Parallax, tilt, reveal, spotlight — every effect is a slider in the inspector. Preview updates as you drag.",
                },
              ].map((s, i) => (
                <Reveal key={s.n} delay={i * 90}>
                  <article className={`stage${i === 0 ? " active" : ""}`}>
                    <span className="status">{s.status}</span>
                    <small>{s.n}</small>
                    <h3>{s.h}</h3>
                    <p>{s.p}</p>
                  </article>
                </Reveal>
              ))}
            </div>
            <div
              style={{
                display: "flex",
                gap: 14,
                alignItems: "center",
                marginTop: 18,
                padding: "18px 22px",
                border: "1px dashed var(--line)",
                borderRadius: 24,
                background: "var(--soft)",
                flexWrap: "wrap",
              }}
            >
              <b style={{ letterSpacing: "-.02em" }}>04 — Publish</b>
              <span style={{ color: "var(--muted)", fontSize: 13, flex: 1 }}>
                One press. Your page goes live at{" "}
                <span className="mono">yourpage.app/your-name</span>, or on your own
                domain with Premium.
              </span>
              <Link className="btn sm" href="/p/nvra">
                See a live page ↗
              </Link>
            </div>
          </div>
        </section>

        {/* ---------------- templates ---------------- */}
        <section className="band" id="templates">
          <div className="shell">
            <SectionHead
              eyebrow="Visual direction"
              title="Templates that already feel custom."
              copy="We start with a strong library of visually distinct templates. Users change content, media and accent — the design quality stays controlled."
              action={{ href: "/templates", label: "Browse all templates" }}
            />
            <div className="gallery">
              {TEMPLATES.map((t, i) => (
                <Link
                  className={`shot ${SHOT_CLASS[i]}`}
                  key={t.id}
                  href={`/templates#${t.id}`}
                >
                  <img src={`/shots/${t.shot}.webp`} alt={`${t.name} template`} />
                  <div className="shot-info">
                    <div>
                      <strong>{t.name}</strong>
                      <span>{t.vibe}</span>
                    </div>
                    <em>{t.minPlan === "free" ? "FREE" : t.minPlan.toUpperCase()}</em>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ---------------- motion lab teaser ---------------- */}
        <section className="band">
          <div className="shell">
            <SectionHead
              eyebrow="Motion, made adjustable"
              title={
                <>
                  Every effect is a slider,
                  <br />
                  not a developer ticket.
                </>
              }
              copy="The Motion Lab is a live bench for all twelve effects in the platform. Drag the controls, watch a real page section react, then send the setting straight into your builder."
              action={{ href: "/examples", label: "Open the Motion Lab" }}
            />
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill,minmax(220px,1fr))",
                gap: 12,
              }}
            >
              {EFFECTS.map((e, i) => (
                <Reveal key={e.id} delay={i * 45}>
                  <Link
                    href={`/examples#${e.id}`}
                    className="card"
                    style={{
                      display: "block",
                      padding: 20,
                      borderRadius: 22,
                      minHeight: 150,
                      transition: ".2s",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        color: "var(--muted)",
                        fontSize: 11,
                        letterSpacing: ".12em",
                      }}
                    >
                      <span>{e.num}</span>
                      <span
                        style={{
                          color:
                            e.minPlan === "free" ? "var(--muted)" : "var(--orange2)",
                        }}
                      >
                        {e.minPlan.toUpperCase()}
                      </span>
                    </div>
                    <b
                      style={{
                        display: "block",
                        fontSize: 20,
                        letterSpacing: "-.04em",
                        margin: "30px 0 8px",
                      }}
                    >
                      {e.title}
                    </b>
                    <span
                      style={{
                        color: "var(--muted)",
                        fontSize: 12,
                        lineHeight: 1.5,
                        display: "block",
                      }}
                    >
                      {e.tags.join(" · ")}
                    </span>
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ---------------- toolkit ---------------- */}
        <section className="band" id="tools">
          <div className="shell">
            <SectionHead
              eyebrow="The first toolkit"
              title="Simple enough to launch. Useful enough to sell."
              copy="The first version focuses on the things DJs need every week. More modules can be activated as the builder grows."
            />
            <ToolDeck />
          </div>
        </section>

        {/* ---------------- product path ---------------- */}
        <section className="band">
          <div className="shell">
            <SectionHead
              eyebrow="Product path"
              title="One builder. Different businesses."
              copy="We build the architecture once and activate the right modules for each type of page."
            />
            <div className="build-row">
              <article className="stage active">
                <span className="status">START</span>
                <small>01</small>
                <h3>DJ Pages</h3>
                <p>
                  Profile, music, sets, events, booking, social links, feedback and
                  simple analytics.
                </p>
              </article>
              <article className="stage">
                <span className="status">NEXT</span>
                <small>02</small>
                <h3>Clubs &amp; Venues</h3>
                <p>
                  Events, reservations, VIP, tables, menus, hours, maps and custom
                  services with image, price and conditions.
                </p>
              </article>
              <article className="stage">
                <span className="status">EXPAND</span>
                <small>03</small>
                <h3>Tickets &amp; Sales</h3>
                <p>
                  Ticket types, payment, QR validation, promoters, inventory, table
                  maps and performance analytics.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* ---------------- pricing ---------------- */}
        <section className="band" id="pricing">
          <div className="shell">
            <SectionHead
              eyebrow="Pricing"
              title="Start free. Grow into the tools you need."
              copy="A free page must already look good. Upgrades unlock control, professional tools and customization."
              action={{ href: "/pricing", label: "Compare every plan" }}
            />
            <PricingCards compact />
          </div>
        </section>

        {/* ---------------- cta ---------------- */}
        <section className="band">
          <div className="shell">
            <div className="cta">
              <div className="eyebrow" style={{ color: "#ddd" }}>
                Your page is your stage
              </div>
              <h2>
                Look custom.
                <br />
                <span style={{ color: "#ff9d47" }}>Move better.</span>
              </h2>
              <div className="cta-row">
                <p>
                  Start with a beautiful DJ page today. Use the same platform
                  tomorrow for your venue, event, reservations and ticket sales.
                </p>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <Link className="btn primary" href="/start">
                    Create your page ↗
                  </Link>
                  <Link
                    className="btn"
                    style={{ color: "white", borderColor: "rgba(255,255,255,.2)" }}
                    href="/dashboard"
                  >
                    Open backoffice
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
