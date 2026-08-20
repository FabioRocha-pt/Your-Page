/* ============================================================
   POST /api/domain — claim a custom domain and verify it for real.

   This performs an actual CNAME lookup rather than pretending. It
   reports what DNS returned, so the owner can see why a claim failed
   instead of staring at a spinner.
   ============================================================ */
import { NextResponse } from "next/server";
import { promises as dns } from "node:dns";
import { getSite, setDomain } from "@/lib/store";
import { apiUser } from "@/lib/session";
import { entitlementsFor } from "@/lib/plans";
import type { DomainClaim } from "@/lib/schema";
import { CNAME_TARGET, isHost, normalizeHost } from "@/lib/domains";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const user = await apiUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const { siteId, host } = (await req.json().catch(() => ({}))) as {
    siteId?: string;
    host?: string;
  };

  if (!siteId) {
    return NextResponse.json({ error: "siteId is required." }, { status: 400 });
  }
  const site = await getSite(siteId);
  if (!site) return NextResponse.json({ error: "Not found." }, { status: 404 });
  if (site.ownerId !== user.id) {
    return NextResponse.json({ error: "Not your page." }, { status: 403 });
  }
  if (!entitlementsFor(user.plan).customDomain) {
    return NextResponse.json(
      { error: "Custom domains are part of the Premium plan.", upgrade: true },
      { status: 402 }
    );
  }

  const clean = normalizeHost(host ?? "");

  // clearing the claim
  if (!clean) {
    const cleared: DomainClaim = {
      host: "",
      status: "unset",
      checkedAt: new Date().toISOString(),
      found: null,
    };
    await setDomain(site.id, cleared);
    return NextResponse.json({ domain: cleared });
  }

  if (!isHost(clean)) {
    return NextResponse.json(
      { error: "That does not look like a domain name." },
      { status: 400 }
    );
  }

  let status: DomainClaim["status"] = "pending";
  let found: string | null = null;
  try {
    const records = await dns.resolveCname(clean);
    found = records.join(", ") || null;
    status = records.some((r) => r.replace(/\.$/, "") === CNAME_TARGET)
      ? "verified"
      : "mismatch";
  } catch {
    // NXDOMAIN or no CNAME yet — the record simply is not there
    status = "pending";
  }

  const claim: DomainClaim = {
    host: clean,
    status,
    checkedAt: new Date().toISOString(),
    found,
  };
  await setDomain(site.id, claim);
  return NextResponse.json({ domain: claim, target: CNAME_TARGET });
}
