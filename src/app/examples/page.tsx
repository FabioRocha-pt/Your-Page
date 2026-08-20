import type { Metadata } from "next";
import Link from "next/link";
import { Grain, SiteFooter } from "@/components/chrome";
import { Nav } from "@/components/chrome-server";
import { Ticker } from "@/components/marketing";
import { LabIndex } from "@/components/lab/LabIndex";
import {
  DeckBench,
  ParallaxBench,
  RevealBench,
  SpotlightBench,
  TickerBench,
  TiltBench,
} from "@/components/lab/benches-a";
import {
  AudioBench,
  GradientBench,
  GrainBench,
  MagneticBench,
  StickyBench,
  TrailBench,
} from "@/components/lab/benches-b";
import { EFFECTS } from "@/lib/effects";

export const metadata: Metadata = {
  title: "Motion Lab — twelve effects you can actually touch",
  description:
    "Every motion effect in YourPage, on a live bench with real controls. Drag the sliders, see a page section react, then send the setting to your builder.",
};

export default function ExamplesPage() {
  const free = EFFECTS.filter((e) => e.minPlan === "free").length;
  return (
    <>
      <Grain />
      <Nav />
      <main>
        <section className="lab-hero">
          <div className="shell">
            <div className="eyebrow">Motion Lab</div>
            <h1>
              Twelve effects.
              <br />
              <span className="gradient">All of them yours to tune.</span>
            </h1>
            <p className="lead">
              Motion is the difference between a link-in-bio and a page people
              remember. Every effect below is the exact code that ships on a
              published YourPage — running live, with the same controls you get in
              the builder&apos;s inspector.
            </p>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <Link className="btn primary" href="/start">
                Build with these ↗
              </Link>
              <Link className="btn" href="/p/nvra">
                See them on a real page
              </Link>
            </div>
            <div className="lab-stats">
              <div>
                <b>12</b>
                <span>Live effects</span>
              </div>
              <div>
                <b>{free}</b>
                <span>On the free plan</span>
              </div>
              <div>
                <b>0</b>
                <span>Lines you write</span>
              </div>
              <div>
                <b>60fps</b>
                <span>Transform-only, no layout thrash</span>
              </div>
            </div>
          </div>
        </section>

        <Ticker
          words={EFFECTS.map((e) => e.title)}
          label="Effect catalog"
        />

        <div className="shell">
          <div className="lab-layout">
            <LabIndex />
            <div className="lab-benches">
              <ParallaxBench />
              <TiltBench />
              <RevealBench />
              <DeckBench />
              <TickerBench />
              <SpotlightBench />
              <MagneticBench />
              <GradientBench />
              <StickyBench />
              <AudioBench />
              <TrailBench />
              <GrainBench />

              <section className="bench" style={{ borderStyle: "dashed" }}>
                <div className="bench-head">
                  <div>
                    <h3>Bring your own</h3>
                    <p>
                      Premium pages accept custom motion presets. Save a
                      combination from any bench above, name it, and it becomes a
                      one-click character you can apply to any section — or hand to
                      the rest of your crew.
                    </p>
                  </div>
                  <span className="bench-num">13</span>
                </div>
                <div className="bench-foot">
                  <span className="where">
                    Everything you pressed <b>Use this</b> on is saved in your motion
                    kit and offered in the builder inspector.
                  </span>
                  <Link className="btn sm accent" href="/start">
                    Open the builder ↗
                  </Link>
                </div>
              </section>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
