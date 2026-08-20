import { Fragment } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Grain, SiteFooter } from "@/components/chrome";
import { Nav } from "@/components/chrome-server";
import { PricingCards } from "@/components/pricing";
import { Reveal, SectionHead, Ticker } from "@/components/marketing";
import { COMPARE, FAQ, isSandbox } from "@/lib/plans";
import { currentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pricing — start free, grow into the tools",
  description:
    "Free, Pro and Premium plans for YourPage. Compare sections, motion controls, booking tools, analytics and custom domains. Prices in EUR and CVE.",
};

function Cell({ v }: { v: string }) {
  if (v === "yes") return <span className="yes">✓</span>;
  if (v === "no") return <span className="no">—</span>;
  return <>{v}</>;
}

export default async function PricingPage() {
  const user = await currentUser();
  const sandbox = isSandbox();

  return (
    <>
      <Grain />
      <Nav />
      <main>
        <section className="band" style={{ paddingTop: 150 }}>
          <div className="shell">
            <div className="eyebrow">Pricing</div>
            <h1
              style={{
                fontSize: "clamp(48px,7vw,104px)",
                lineHeight: 0.86,
                letterSpacing: "-.072em",
                margin: "0 0 24px",
              }}
            >
              Start free.
              <br />
              <span className="gradient">Pay when it pays you.</span>
            </h1>
            <p className="lead">
              A free page must already look good — that is the rule the product is
              built on. Upgrades buy control, professional tools and the motion that
              makes people stop scrolling.
            </p>
            {sandbox ? (
              <div className="sandbox-note" style={{ maxWidth: 620 }}>
                <b>Sandbox checkout is active.</b> No Stripe keys are configured, so
                purchases run through the local order flow — every record, entitlement
                and receipt behaves exactly as it will in production. Add
                <span className="mono"> STRIPE_SECRET_KEY</span> to switch to the real
                gateway.
              </div>
            ) : null}
            <PricingCards currentPlan={user?.plan} />
          </div>
        </section>

        <Ticker
          words={[
            "No setup fee",
            "Cancel anytime",
            "EUR or CVE",
            "Your page stays online",
            "Upgrade mid-build",
          ]}
          label="Billing facts"
        />

        <section className="band">
          <div className="shell">
            <SectionHead
              eyebrow="Line by line"
              title="What each plan actually gives you."
              copy="No asterisks. If a row says yes, it is in the product today."
            />
            <div style={{ overflowX: "auto" }}>
              <table className="compare">
                <thead>
                  <tr>
                    <th style={{ minWidth: 200 }}>Feature</th>
                    <th className="plan">
                      <b>Free</b>
                      <span>€0</span>
                    </th>
                    <th className="plan">
                      <b>Pro</b>
                      <span>€25 / mo</span>
                    </th>
                    <th className="plan">
                      <b>Premium</b>
                      <span>€50 / mo</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {COMPARE.map((group) => (
                    <Fragment key={group.group}>
                      <tr className="grp">
                        <td colSpan={4}>{group.group}</td>
                      </tr>
                      {group.rows.map((r) => (
                        <tr key={`${group.group}-${r.label}`}>
                          <td style={{ color: "var(--text)" }}>{r.label}</td>
                          <td className="c">
                            <Cell v={r.free} />
                          </td>
                          <td className="c">
                            <Cell v={r.pro} />
                          </td>
                          <td className="c">
                            <Cell v={r.premium} />
                          </td>
                        </tr>
                      ))}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section className="band">
          <div className="shell">
            <SectionHead
              eyebrow="Questions"
              title="The things people ask before paying."
            />
            <div className="faq">
              {FAQ.map((f, i) => (
                <Reveal key={f.q} delay={i * 50}>
                  <details>
                    <summary>{f.q}</summary>
                    <p>{f.a}</p>
                  </details>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="band">
          <div className="shell">
            <div className="cta" style={{ minHeight: 340 }}>
              <div className="eyebrow" style={{ color: "#ddd" }}>
                No card needed to start
              </div>
              <h2 style={{ fontSize: "clamp(44px,6.5vw,86px)" }}>
                Build it first.
                <br />
                <span style={{ color: "#ff9d47" }}>Decide after.</span>
              </h2>
              <div className="cta-row">
                <p>
                  Create the page on Free, publish it, send it to a promoter. Upgrade
                  the day it starts earning.
                </p>
                <Link className="btn primary" href="/start">
                  Create your page ↗
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
