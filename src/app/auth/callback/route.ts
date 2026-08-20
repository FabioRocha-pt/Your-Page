/* ============================================================
   GET /auth/callback — where a sign-in link lands.

   Supabase can deliver a session in three different shapes depending on
   how the link was minted and which client asked for it:

     ?code=…                    PKCE, what createBrowserClient uses
     ?token_hash=…&type=…       server-side verification
     #access_token=…            implicit — the fragment never reaches us

   All three are handled. The third cannot be read on the server at all,
   so that case is served a minimal page whose only job is to hand the
   fragment back over POST. Getting this wrong means a link that looks
   fine in the inbox and dies on arrival.
   ============================================================ */
import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { supabaseServer } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Only ever redirect inside this app. */
function safeNext(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/dashboard";
  return raw;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const next = safeNext(url.searchParams.get("next"));
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  const errorDescription = url.searchParams.get("error_description");

  const bounce = (message: string) =>
    NextResponse.redirect(
      new URL(`/login?error=${encodeURIComponent(message)}`, url.origin)
    );

  if (errorDescription) return bounce(errorDescription);

  const db = await supabaseServer();

  // 1 — PKCE
  if (code) {
    const { error } = await db.auth.exchangeCodeForSession(code);
    return error ? bounce(error.message) : NextResponse.redirect(new URL(next, url.origin));
  }

  // 2 — server-side one-time token
  if (tokenHash && type) {
    const { error } = await db.auth.verifyOtp({ token_hash: tokenHash, type });
    return error ? bounce(error.message) : NextResponse.redirect(new URL(next, url.origin));
  }

  // 3 — implicit: the tokens are in the fragment, which is client-only
  return new NextResponse(fragmentHandoff(next), {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

/**
 * A page with no content and one job: if the URL carries an implicit-flow
 * fragment, POST it to /api/auth/session so the cookies can be set properly,
 * then continue. Anything else is a genuinely broken link.
 */
function fragmentHandoff(next: string): string {
  const target = JSON.stringify(next);
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Signing you in…</title>
<style>
  html{color-scheme:dark light}
  body{margin:0;min-height:100svh;display:grid;place-items:center;background:#08080a;color:#f7f7f8;
       font:500 14px/1.6 Inter,system-ui,sans-serif}
  .m{width:34px;height:34px;border-radius:11px;display:grid;place-items:center;margin:0 auto 14px;
     background:linear-gradient(135deg,#ff6a00,#ffbe55);color:#111;font-weight:900}
  p{color:#a4a4ae;text-align:center}
</style></head>
<body><div><div class="m">Y</div><p id="s">Signing you in…</p></div>
<script>
(function () {
  var next = ${target};
  var h = new URLSearchParams(location.hash.slice(1));
  var access_token = h.get("access_token");
  var refresh_token = h.get("refresh_token");
  if (!access_token || !refresh_token) {
    location.replace("/login?error=" + encodeURIComponent("That sign-in link is incomplete or has already been used."));
    return;
  }
  fetch("/api/auth/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ access_token: access_token, refresh_token: refresh_token })
  }).then(function (r) {
    if (!r.ok) throw new Error("session");
    history.replaceState(null, "", location.pathname);
    location.replace(next);
  }).catch(function () {
    document.getElementById("s").textContent = "Could not complete sign in.";
    location.replace("/login?error=" + encodeURIComponent("Could not complete sign in. Request a new link."));
  });
})();
</script></body></html>`;
}
