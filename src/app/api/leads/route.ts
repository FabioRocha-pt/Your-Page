/* ============================================================
   POST /api/leads  — a booking enquiry from a published page
   GET  /api/leads  — the signed-in artist's inbox
   ============================================================ */
import { NextResponse } from "next/server";
import { createLead, getSite, listLeads, siteOwnerContact } from "@/lib/store";
import { leadConfirmation, leadNotification, send, type LeadMailInput } from "@/lib/email";
import { apiUser } from "@/lib/session";
import { clientIp, hit, tooMany } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await apiUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  return NextResponse.json({ leads: await listLeads(user.id) });
}

export async function POST(req: Request) {
  /* This endpoint is public by necessity — it is the booking form on every
     published page. Two limits: one per sender, one per target, so nobody can
     flood a single artist's inbox even from many addresses. */
  const ip = clientIp(req);
  const perSender = hit(`lead:ip:${ip}`, 5, 10 * 60_000);
  if (!perSender.ok) {
    return tooMany(perSender, "Too many enquiries sent. Try again shortly.");
  }

  const b = (await req.json().catch(() => ({}))) as Record<string, string>;

  const siteId = (b.siteId ?? "").trim();
  const site = siteId ? await getSite(siteId) : null;
  if (!site) {
    return NextResponse.json({ error: "Unknown page." }, { status: 404 });
  }

  const perTarget = hit(`lead:site:${site.id}`, 30, 60 * 60_000);
  if (!perTarget.ok) {
    return tooMany(perTarget, "This page is receiving too many enquiries right now.");
  }

  const name = (b.name ?? "").trim();
  const email = (b.email ?? "").trim();
  if (name.length < 2 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return NextResponse.json(
      { error: "A name and a valid email are required." },
      { status: 400 }
    );
  }

  const leadId = await createLead({
    siteId: site.id,
    siteSlug: site.slug,
    name: name.slice(0, 120),
    email: email.slice(0, 160),
    date: (b.date ?? "").slice(0, 20),
    city: (b.city ?? "").slice(0, 120),
    budget: (b.budget ?? "").slice(0, 40),
    eventType: (b.eventType ?? "").slice(0, 40),
    message: (b.message ?? "").slice(0, 2000),
  });

  if (!leadId) {
    return NextResponse.json(
      { error: "That page is not accepting enquiries." },
      { status: 400 }
    );
  }

  /* Notify, but never at the enquiry's expense. The lead is already in the
     database; if the mail provider is down the promoter must still get a
     confirmed submission rather than an error that makes them send it twice.
     Awaited rather than fire-and-forget because serverless runtimes kill the
     process the moment the response is returned. */
  await notify({
    artistName: "",
    pageTitle: site.title,
    pageSlug: site.slug,
    name,
    email,
    date: (b.date ?? "").slice(0, 20),
    city: (b.city ?? "").slice(0, 120),
    budget: (b.budget ?? "").slice(0, 40),
    eventType: (b.eventType ?? "").slice(0, 40),
    message: (b.message ?? "").slice(0, 2000),
    appUrl: process.env.NEXT_PUBLIC_APP_URL ?? new URL(req.url).origin,
    siteId: site.id,
  }).catch((e) => console.error("[leads] notification failed:", e));

  return NextResponse.json({ ok: true, id: leadId }, { status: 201 });
}

async function notify(input: LeadMailInput & { siteId: string }): Promise<void> {
  const owner = await siteOwnerContact(input.siteId);
  if (!owner) {
    console.warn("[leads] no owner contact for site", input.siteId);
    return;
  }

  const payload: LeadMailInput = { ...input, artistName: owner.name };

  const toArtist = leadNotification(payload);
  toArtist.to = owner.email;

  // both go out together; a failure in one must not skip the other
  const [artist, promoter] = await Promise.all([
    send(toArtist),
    send(leadConfirmation(payload)),
  ]);

  if (!artist.ok) console.error("[leads] artist notification:", artist.error);
  if (!promoter.ok) console.error("[leads] promoter confirmation:", promoter.error);
}
