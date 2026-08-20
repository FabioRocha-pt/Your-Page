import type { Metadata } from "next";
import Link from "next/link";
import { Grain, SiteFooter } from "@/components/chrome";
import { Nav } from "@/components/chrome-server";
import { DashTabs, LeadRow } from "@/components/dashboard/parts";
import { listLeads } from "@/lib/store";
import { requireUser } from "@/lib/session";
import { emailConfigured } from "@/lib/email";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Booking inbox" };

export default async function LeadsPage() {
  const user = await requireUser("/dashboard/leads");
  const leads = await listLeads(user.id);
  const counts = {
    new: leads.filter((l) => l.status === "new").length,
    won: leads.filter((l) => l.status === "won").length,
  };

  return (
    <>
      <Grain />
      <Nav />
      <main>
        <div className="shell dash">
          <div className="dash-head">
            <div>
              <div className="eyebrow">Convert</div>
              <h1>Booking inbox</h1>
              <p className="micro" style={{ marginTop: 10 }}>
                {leads.length} enquiries · {counts.new} unread · {counts.won} won
              </p>
            </div>
            <Link className="btn" href="/dashboard">
              Back to overview
            </Link>
          </div>

          <DashTabs active="leads" />

          {emailConfigured() ? null : (
            <div className="sandbox-note" style={{ marginBottom: 22 }}>
              <b>Email notifications are in log mode.</b> Enquiries are saved and
              shown here, but nothing is leaving the server. Set{" "}
              <span className="mono">RESEND_API_KEY</span> and they reach your inbox
              — and the promoter gets a confirmation.
            </div>
          )}

          {leads.length ? (
            <div className="card" style={{ padding: 0, overflow: "hidden" }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>From</th>
                    <th>When / where</th>
                    <th>Type / budget</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {leads.map((l) => (
                    <LeadRow key={l.id} lead={l} />
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="card empty-state">
              <span className="big">⌁</span>
              <b style={{ display: "block", color: "var(--text)", fontSize: 18, marginBottom: 8 }}>
                No enquiries yet
              </b>
              <p style={{ maxWidth: 380, margin: "0 auto 20px", lineHeight: 1.7 }}>
                Every submission from a booking section on a published page lands here,
                with date, city, budget and event type attached.
              </p>
              <Link className="btn accent" href="/dashboard">
                Publish a page first ↗
              </Link>
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
