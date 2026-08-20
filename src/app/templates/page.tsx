import type { Metadata } from "next";
import Link from "next/link";
import { Grain, SiteFooter } from "@/components/chrome";
import { Nav } from "@/components/chrome-server";
import { Reveal, SectionHead, Ticker, TiltCard } from "@/components/marketing";
import { TEMPLATES } from "@/lib/templates";
import { EFFECTS } from "@/lib/effects";

export const metadata: Metadata = {
  title: "Templates — five directions, all of them finished",
  description:
    "Every YourPage template with its motion character, section list and the plan it needs. Change content and accent; the design quality stays controlled.",
};

export default function TemplatesPage() {
  return (
    <>
      <Grain />
      <Nav />
      <main>
        <section className="band" style={{ paddingTop: 150, paddingBottom: 40 }}>
          <div className="shell">
            <div className="eyebrow">Visual direction</div>
            <h1
              style={{
                fontSize: "clamp(48px,7vw,104px)",
                lineHeight: 0.86,
                letterSpacing: "-.072em",
                margin: "0 0 24px",
              }}
            >
              Five directions.
              <br />
              <span className="gradient">None of them a blank page.</span>
            </h1>
            <p className="lead">
              A template is not a wireframe here — it is a finished page with its own
              type, palette and motion character. You swap the content; the design
              decisions are already made.
            </p>
            <Link className="btn primary" href="/start">
              Start with one ↗
            </Link>
          </div>
        </section>

        <Ticker
          words={TEMPLATES.map((t) => t.name)}
          label="Template library"
        />

        <section className="band" style={{ paddingTop: 60 }}>
          <div className="shell" style={{ display: "grid", gap: 26 }}>
            {TEMPLATES.map((t, i) => (
              <Reveal key={t.id} delay={i * 60}>
                <article
                  id={t.id}
                  className="card"
                  style={{
                    padding: 0,
                    overflow: "hidden",
                    display: "grid",
                    gridTemplateColumns: "minmax(0,1fr) minmax(0,1.05fr)",
                    scrollMarginTop: 100,
                  }}
                >
                  <div style={{ padding: 32, display: "flex", flexDirection: "column" }}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: 22,
                      }}
                    >
                      <span
                        className="mono"
                        style={{ fontSize: 11, color: "var(--muted)", letterSpacing: ".14em" }}
                      >
                        0{i + 1} / {t.mode.toUpperCase()}
                      </span>
                      <span className={`pill${t.minPlan === "free" ? "" : " on"}`}>
                        {t.minPlan === "free" ? "Free plan" : `${t.minPlan} plan`}
                      </span>
                    </div>
                    <h2
                      style={{
                        fontSize: "clamp(34px,4.4vw,58px)",
                        letterSpacing: "-.06em",
                        lineHeight: 0.94,
                        margin: "0 0 10px",
                      }}
                    >
                      {t.name}
                    </h2>
                    <p style={{ color: "var(--orange2)", fontSize: 12, letterSpacing: ".14em", textTransform: "uppercase", margin: "0 0 18px" }}>
                      {t.vibe}
                    </p>

                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 22 }}>
                      {t.tags.map((tag) => (
                        <span className="pill" key={tag}>
                          {tag}
                        </span>
                      ))}
                    </div>

                    <div className="divider" style={{ margin: "6px 0 18px" }} />

                    <div style={{ display: "grid", gap: 14, fontSize: 13 }}>
                      <div>
                        <b style={{ display: "block", fontSize: 11, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 8 }}>
                          Sections included
                        </b>
                        <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                          {t.blocks.map((b) => (
                            <span
                              key={b}
                              className="mono"
                              style={{
                                fontSize: 10,
                                padding: "5px 8px",
                                borderRadius: 8,
                                background: "var(--soft)",
                                border: "1px solid var(--line)",
                              }}
                            >
                              {b}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div>
                        <b style={{ display: "block", fontSize: 11, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 8 }}>
                          Motion character
                        </b>
                        <span style={{ color: "var(--muted)", lineHeight: 1.7 }}>
                          {t.motion.reveal} entrance · parallax{" "}
                          {t.motion.parallax.toFixed(2)}
                          {t.motion.tilt ? ` · ${t.motion.tilt}° tilt` : ""}
                          {t.motion.spotlight ? " · cursor spotlight" : ""}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: 8, marginTop: "auto", paddingTop: 26, flexWrap: "wrap" }}>
                      <Link className="btn accent" href={`/start?template=${t.id}`}>
                        Use {t.name} ↗
                      </Link>
                      <Link className="btn" href="/examples">
                        See its motion
                      </Link>
                    </div>
                  </div>

                  <TiltCard max={6}>
                    <div
                      style={{
                        height: "100%",
                        minHeight: 420,
                        backgroundImage: `url("/shots/${t.shot}.webp")`,
                        backgroundSize: "cover",
                        backgroundPosition: "top center",
                        borderLeft: "1px solid var(--line)",
                      }}
                    />
                  </TiltCard>
                </article>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="band">
          <div className="shell">
            <SectionHead
              eyebrow="Under every template"
              title="The same twelve effects."
              copy="A template only decides the defaults. Every effect stays adjustable per section, on any template you pick."
              action={{ href: "/examples", label: "Open the Motion Lab" }}
            />
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {EFFECTS.map((e) => (
                <Link key={e.id} className="pill" href={`/examples#${e.id}`}>
                  {e.num} · {e.title}
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
