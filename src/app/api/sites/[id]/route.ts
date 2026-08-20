/* ============================================================
   GET    /api/sites/:id  — read one page
   PUT    /api/sites/:id  — save the whole document (builder autosave)
   DELETE /api/sites/:id
   ============================================================ */
import { NextResponse } from "next/server";
import { deleteSite, getSite, saveSite, slugTaken } from "@/lib/store";
import { apiUser } from "@/lib/session";
import { entitlementsFor } from "@/lib/plans";
import { blockMeta, slugify, type Site } from "@/lib/schema";
import { planAllows } from "@/lib/plans";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

const unauthorised = () =>
  NextResponse.json({ error: "Sign in first." }, { status: 401 });

export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  const site = await getSite(id);
  if (!site) return NextResponse.json({ error: "Not found." }, { status: 404 });
  return NextResponse.json({ site });
}

export async function PUT(req: Request, { params }: Ctx) {
  const { id } = await params;
  const user = await apiUser();
  if (!user) return unauthorised();
  const current = await getSite(id);
  if (!current) return NextResponse.json({ error: "Not found." }, { status: 404 });
  if (current.ownerId !== user.id) {
    return NextResponse.json({ error: "Not your page." }, { status: 403 });
  }

  const incoming = (await req.json().catch(() => null)) as { site?: Site } | null;
  if (!incoming?.site) {
    return NextResponse.json({ error: "Missing site document." }, { status: 400 });
  }

  const next = incoming.site;

  /* Saving is deliberately permissive about plan limits.
     A document may legitimately hold more than the plan publishes — after a
     downgrade, or after a template swap — and deleting the overflow would
     destroy work the artist paid for once. Entitlements are enforced where
     they are visible instead: the renderer refuses to publish sections the
     plan does not cover, and the builder refuses to add new ones. Only the
     *count* is reported back so the studio can warn. */
  const ent = entitlementsFor(user.plan);
  const overflow = next.blocks.filter(
    (b, i) =>
      !planAllows(user.plan, blockMeta(b.type).minPlan) ||
      (Number.isFinite(ent.blocksPerSite) && i >= ent.blocksPerSite)
  ).length;

  let slug = slugify(next.slug || current.slug) || current.slug;
  if (slug !== current.slug && (await slugTaken(slug, current.id))) {
    slug = `${slug}-${Math.random().toString(36).slice(2, 5)}`;
  }

  const merged: Site = {
    ...current,
    title: next.title || current.title,
    slug,
    template: next.template || current.template,
    theme: next.theme ?? current.theme,
    blocks: next.blocks,
    // ownership, plan and publish state are server-owned
    plan: user.plan,
    ownerId: current.ownerId,
    id: current.id,
    published: current.published,
    publishedAt: current.publishedAt,
    createdAt: current.createdAt,
    updatedAt: current.updatedAt,
  };

  const saved = await saveSite(merged);
  return NextResponse.json({
    site: saved,
    slugChanged: slug !== next.slug,
    hiddenByPlan: overflow,
  });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params;
  const user = await apiUser();
  if (!user) return unauthorised();
  const site = await getSite(id);
  if (!site) return NextResponse.json({ error: "Not found." }, { status: 404 });
  if (site.ownerId !== user.id) {
    return NextResponse.json({ error: "Not your page." }, { status: 403 });
  }
  await deleteSite(id);
  return NextResponse.json({ ok: true });
}
