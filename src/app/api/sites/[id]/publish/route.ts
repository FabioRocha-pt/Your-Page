/* ============================================================
   POST /api/sites/:id/publish  — take a page live, or pull it down
   ============================================================ */
import { NextResponse } from "next/server";
import { getSite, patchSite } from "@/lib/store";
import { apiUser } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const user = await apiUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const site = await getSite(id);
  if (!site) return NextResponse.json({ error: "Not found." }, { status: 404 });
  if (site.ownerId !== user.id) {
    return NextResponse.json({ error: "Not your page." }, { status: 403 });
  }

  const { publish } = (await req.json().catch(() => ({}))) as { publish?: boolean };
  const live = publish !== false;

  const updated = await patchSite(id, {
    published: live,
    publishedAt: live ? new Date().toISOString() : site.publishedAt,
  });

  return NextResponse.json({ site: updated, url: `/p/${site.slug}` });
}
