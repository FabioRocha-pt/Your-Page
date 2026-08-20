/* ============================================================
   GET  /api/sites  — pages owned by the signed-in account
   POST /api/sites  — create a page from a template
   ============================================================ */
import { NextResponse } from "next/server";
import { createSite, listSites } from "@/lib/store";
import { apiUser } from "@/lib/session";
import { entitlementsFor, planAllows } from "@/lib/plans";
import { getTemplate } from "@/lib/templates";
import { slugify } from "@/lib/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const unauthorised = () =>
  NextResponse.json({ error: "Sign in first." }, { status: 401 });

export async function GET() {
  const user = await apiUser();
  if (!user) return unauthorised();
  return NextResponse.json({ sites: await listSites(user.id) });
}

export async function POST(req: Request) {
  const user = await apiUser();
  if (!user) return unauthorised();
  const body = (await req.json().catch(() => ({}))) as {
    title?: string;
    slug?: string;
    template?: string;
  };

  const title = (body.title ?? "").trim();
  if (title.length < 2) {
    return NextResponse.json(
      { error: "Give the page a name of at least two characters." },
      { status: 400 }
    );
  }

  const ent = entitlementsFor(user.plan);
  const existing = await listSites(user.id);
  if (existing.length >= ent.sites) {
    return NextResponse.json(
      {
        error: `Your ${user.plan} plan includes ${ent.sites} page${ent.sites > 1 ? "s" : ""}. Upgrade to add more.`,
        upgrade: true,
      },
      { status: 402 }
    );
  }

  const tpl = getTemplate(body.template ?? "afterdark");
  if (!planAllows(user.plan, tpl.minPlan)) {
    return NextResponse.json(
      {
        error: `The ${tpl.name} template needs the ${tpl.minPlan} plan.`,
        upgrade: true,
      },
      { status: 402 }
    );
  }

  const site = await createSite({
    ownerId: user.id,
    title,
    slug: slugify(body.slug || title) || "page",
    templateId: tpl.id,
    plan: user.plan,
  });

  return NextResponse.json({ site }, { status: 201 });
}
