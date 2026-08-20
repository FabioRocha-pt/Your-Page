/* ============================================================
   POST /api/auth/session — completes an implicit-flow sign in.

   Takes the tokens the callback page recovered from the URL fragment and
   turns them into proper httpOnly cookies. `setSession` verifies the JWT
   against Supabase before writing anything, so a forged token is rejected
   here rather than trusted.
   ============================================================ */
import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { clientIp, hit, tooMany } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  // token stuffing has no cost to the attacker; make it have one
  const limit = hit(`session:${clientIp(req)}`, 10, 5 * 60_000);
  if (!limit.ok) return tooMany(limit, "Too many attempts. Wait a moment.");

  const { access_token, refresh_token } = (await req
    .json()
    .catch(() => ({}))) as {
    access_token?: string;
    refresh_token?: string;
  };

  if (!access_token || !refresh_token) {
    return NextResponse.json({ error: "Incomplete token pair." }, { status: 400 });
  }

  const db = await supabaseServer();
  const { data, error } = await db.auth.setSession({ access_token, refresh_token });
  if (error || !data.session) {
    return NextResponse.json(
      { error: error?.message ?? "That link is no longer valid." },
      { status: 401 }
    );
  }

  return NextResponse.json({ ok: true });
}
