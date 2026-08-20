import type { Metadata } from "next";
import Link from "next/link";
import { Grain, SiteFooter } from "@/components/chrome";
import { Nav } from "@/components/chrome-server";
import { DashTabs, SiteActions } from "@/components/dashboard/parts";
import { listLeads, listSites, statsForOwner } from "@/lib/store";
import { requireUser } from "@/lib/session";
import { entitlementsFor, getPlan } from "@/lib/plans";
import { getTemplate } from "@/lib/templates";
import { TREND_DAYS } from "@/lib/schema";
import { cover } from "@/lib/art";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Backoffice" };

export default async function Dashboard() {
  const user = await requireUser("/dashboard");
  const [sites, leads, stats] = await Promise.all([
    listSites(user.id),
    listLeads(user.id),
    statsForOwner(user.id),
  ]);
  const ent = entitlementsFor(user.plan);
  const plan = getPlan(user.plan);

  const views = stats.total.views;
  const clicks = stats.total.clicks;
  const newLeads = leads.filter((l) => l.status === "new").length;
  // one combined trend line across every page the account owns
  const trend = stats.total.trend;
  const peak = Math.max(1, ...trend);
  const ctr = views ? Math.round((clicks / views) * 100) : 0;

  /* Real week-over-week movement from the buckets, not a decorative number.
     With no history to compare against it says so rather than inventing one. */
  const half = Math.floor(TREND_DAYS / 2);
  const recent = trend.slice(half).reduce((a, b) => a + b, 0);
  const prior = trend.slice(0, half).reduce((a, b) => a + b, 0);
  const delta = prior ? Math.round(((recent - prior) / prior) * 100) : null;

  return (
    <>
      <Grain />
      <Nav />
      <main>
        <div className="shell dash">
          <div className="dash-head">
            <div>
              <div className="eyebrow">Backoffice</div>
              <h1>
                {user.name}
                <span style={{ color: "var(--muted)" }}>.</span>
              </h1>
              <p className="micro" style={{ marginTop: 10 }}>
                {plan.name} plan · {sites.length}/{ent.sites} pages ·{" "}
                {user.subscriptionStatus === "active"
                  ? `renews ${user.currentPeriodEnd ? new Date(user.currentPeriodEnd).toLocaleDateString("en-GB") : "—"}`
                  : "no active subscription"}
              </p>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Link className="btn" href="/examples">
                Motion Lab
              </Link>
              <Link className="btn accent" href="/start">
                New page +
              </Link>
            </div>
          </div>

          <DashTabs active="overview" />

          <div className="stat-grid">
            <div className="stat">
              <span>Page views</span>
              <b>{views.toLocaleString("en-GB")}</b>
              {delta === null ? (
                <em style={{ color: "var(--muted)" }}>
                  {recent ? "first week of data" : "no visits yet"}
                </em>
              ) : (
                <em className={delta < 0 ? "down" : undefined}>
                  {delta >= 0 ? "+" : ""}
                  {delta}% vs previous 7 days
                </em>
              )}
              <div className="spark">
                {trend.map((v, i) => (
                  <i key={i} style={{ height: `${(v / peak) * 100}%` }} />
                ))}
              </div>
            </div>
            <div className="stat">
              <span>Link clicks</span>
              <b>{clicks.toLocaleString("en-GB")}</b>
              <em style={clicks ? undefined : { color: "var(--muted)" }}>
                {clicks ? `${ctr}% of visits act` : "no clicks tracked yet"}
              </em>
            </div>
            <div className="stat">
              <span>Booking enquiries</span>
              <b>{leads.length}</b>
              {newLeads ? (
                <em>{newLeads} unread</em>
              ) : (
                <em className="down">nothing new</em>
              )}
            </div>
            <div className="stat">
              <span>Live pages</span>
              <b>
                {sites.filter((s) => s.published).length}
                <span style={{ fontSize: 18, color: "var(--muted)" }}>/{sites.length}</span>
              </b>
              <em>{ent.ads ? "ads shown on free" : "no advertising"}</em>
            </div>
          </div>

          <div className="site-grid">
            {sites.map((s) => {
              const tpl = getTemplate(s.template);
              const hero = s.blocks.find((b) => b.type === "hero");
              const heroCover =
                hero?.type === "hero" ? hero.props.cover : "";
              return (
                <article className="site-card" key={s.id}>
                  <div
                    className="cover"
                    style={{
                      backgroundImage: `url("${heroCover || cover(s.slug)}")`,
                    }}
                  >
                    <span className="st" data-live={s.published}>
                      {s.published ? "Live" : "Draft"}
                    </span>
                  </div>
                  <div className="body">
                    <b>{s.title}</b>
                    <span>
                      /p/{s.slug} · {tpl.name}
                    </span>
                    <span style={{ marginTop: 6 }}>
                      {(stats.perSite[s.id]?.views ?? 0).toLocaleString("en-GB")} views ·{" "}
                      {s.blocks.length} sections
                    </span>
                  </div>
                  <div className="foot">
                    <Link className="btn sm accent" href={`/builder/${s.id}`} style={{ flex: 1 }}>
                      Edit
                    </Link>
                    <Link className="btn sm" href={`/p/${s.slug}`} target="_blank">
                      View ↗
                    </Link>
                    <SiteActions id={s.id} title={s.title} />
                  </div>
                </article>
              );
            })}

            {sites.length < ent.sites ? (
              <Link className="site-card new" href="/start">
                <span className="plus">+</span>
                <b>Create a page</b>
                <span className="micro">
                  {ent.sites - sites.length} of {ent.sites} remaining on {plan.name}
                </span>
              </Link>
            ) : (
              <Link className="site-card new" href="/pricing">
                <span className="plus">↗</span>
                <b>Need another page?</b>
                <span className="micro">
                  {plan.name} includes {ent.sites}. Upgrade for more.
                </span>
              </Link>
            )}
          </div>

          {leads.length ? (
            <>
              <div className="dash-head" style={{ marginTop: 44, marginBottom: 16 }}>
                <div>
                  <div className="eyebrow">Latest enquiries</div>
                  <h1 style={{ fontSize: 30 }}>Booking inbox</h1>
                </div>
                <Link className="btn sm" href="/dashboard/leads">
                  Open inbox ↗
                </Link>
              </div>
              <div className="card" style={{ padding: 0, overflow: "hidden" }}>
                <table className="table">
                  <thead>
                    <tr>
                      <th>From</th>
                      <th>Date</th>
                      <th>Budget</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leads.slice(0, 4).map((l) => (
                      <tr key={l.id}>
                        <td className="who">
                          <b>{l.name}</b>
                          <span>
                            {l.eventType || "Enquiry"} · {l.city}
                          </span>
                        </td>
                        <td>{l.date || "—"}</td>
                        <td>{l.budget || "—"}</td>
                        <td>
                          <span className={`tag ${l.status === "new" ? "new" : ""}`}>
                            {l.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : null}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
