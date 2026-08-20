/* ============================================================
   POST /api/track — one visitor action on a published page.

   Called with sendBeacon from the renderer, so it never blocks a
   navigation and never delays the click the visitor asked for.
   ============================================================ */
import { NextResponse } from "next/server";
import { trackClick } from "@/lib/store";
import { clientIp, hit } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let slug = "";
  try {
    // sendBeacon posts a Blob; both shapes are accepted
    const body = await req.text();
    slug = (JSON.parse(body) as { slug?: string }).slug ?? "";
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  if (!slug) return NextResponse.json({ ok: false }, { status: 400 });

  // a real visitor cannot click 60 times a minute; anything more is noise
  if (!hit(`track:${clientIp(req)}:${slug}`, 60, 60_000).ok) {
    return NextResponse.json({ ok: true, counted: false });
  }

  await trackClick(slug);
  return NextResponse.json({ ok: true });
}
