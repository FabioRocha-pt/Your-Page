/**
 * Verifies a Supabase project is wired up correctly.
 *
 *   npm run check:supabase
 *
 * Reads .env.local, then checks connectivity, every table and function the
 * app depends on, the storage bucket, and — importantly — that RLS is
 * actually refusing anonymous reads. Keys are never printed.
 */
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const ENV = path.join(process.cwd(), ".env.local");

/* ---------- env ---------- */
async function loadEnv() {
  if (!existsSync(ENV)) return {};
  const raw = await readFile(ENV, "utf8");
  const out = {};
  for (const line of raw.split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i === -1) continue;
    out[t.slice(0, i).trim()] = t
      .slice(i + 1)
      .trim()
      .replace(/^["']|["']$/g, "");
  }
  return out;
}

const env = { ...(await loadEnv()), ...process.env };
const URL_ = env.NEXT_PUBLIC_SUPABASE_URL;
const ANON = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SERVICE = env.SUPABASE_SERVICE_ROLE_KEY;

let failures = 0;
const pass = (m, extra = "") => console.log(`  \x1b[32mok\x1b[0m    ${m}${extra ? `  ${extra}` : ""}`);
const fail = (m, why = "") => {
  failures++;
  console.log(`  \x1b[31mFAIL\x1b[0m  ${m}${why ? `  — ${why}` : ""}`);
};
const note = (m) => console.log(`  \x1b[90m·\x1b[0m     ${m}`);

console.log("\nSupabase check\n");

/* ---------- 1. environment ---------- */
if (!URL_ || !ANON || !SERVICE) {
  console.log("  Missing keys in .env.local:\n");
  if (!URL_) console.log("    NEXT_PUBLIC_SUPABASE_URL");
  if (!ANON) console.log("    NEXT_PUBLIC_SUPABASE_ANON_KEY");
  if (!SERVICE) console.log("    SUPABASE_SERVICE_ROLE_KEY");
  console.log("\n  Copy them from Project Settings -> API, then run this again.\n");
  process.exit(1);
}
pass("environment", `${new URL(URL_).host}  keys ${ANON.length}/${SERVICE.length} chars`);

if (SERVICE === ANON) {
  fail("service role key", "it is the same value as the anon key");
}

/* ---------- helpers ---------- */
const rest = (key) => async (pathname, init = {}) => {
  const res = await fetch(`${URL_}/rest/v1/${pathname}`, {
    ...init,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
  let body = null;
  try {
    body = JSON.parse(await res.text());
  } catch {
    /* empty body is fine */
  }
  return { status: res.status, body };
};

const asService = rest(SERVICE);
const asAnon = rest(ANON);

/* ---------- 2. connectivity ---------- */
try {
  const r = await asService("profiles?select=id&limit=1");
  if (r.status >= 500) fail("connectivity", `HTTP ${r.status}`);
  else pass("connectivity");
} catch (e) {
  fail("connectivity", e.message);
  console.log("\n  Cannot reach the project. Check the URL and try again.\n");
  process.exit(1);
}

/* ---------- 3. tables ---------- */
console.log("");
const present = new Set();
for (const table of ["profiles", "sites", "page_stats", "leads", "orders"]) {
  const r = await asService(`${table}?select=*&limit=1`);
  if (r.status === 200) {
    present.add(table);
    pass(`table ${table}`);
  } else {
    fail(`table ${table}`, r.body?.message ?? `HTTP ${r.status}`);
  }
}

if (present.size === 0) {
  console.log(
    `\n  \x1b[33mThe schema has not been applied.\x1b[0m\n` +
      `  Run supabase/migrations/0001_init.sql in the SQL Editor,\n` +
      `  then run this again.\n`
  );
  process.exit(1);
}

/* ---------- 4. functions ---------- */
console.log("");
const trend = await asService("rpc/site_trend", {
  method: "POST",
  body: JSON.stringify({
    p_site: "00000000-0000-0000-0000-000000000000",
    p_days: 14,
  }),
});
if (trend.status === 200 && Array.isArray(trend.body) && trend.body.length === 14) {
  pass("function site_trend", "returns 14 gap-filled days");
} else {
  fail("function site_trend", trend.body?.message ?? `HTTP ${trend.status}`);
}

const track = await asAnon("rpc/track_event", {
  method: "POST",
  body: JSON.stringify({ p_slug: "__does_not_exist__", p_kind: "view" }),
});
if (track.status === 200 || track.status === 204) {
  pass("function track_event", "callable by anon");
} else {
  fail("function track_event", track.body?.message ?? `HTTP ${track.status}`);
}

/* ---------- 5. RLS is really on ---------- */
/* A probe against a table that does not exist also "returns no rows", so
   each check states plainly when it could not actually be performed. */
console.log("");
const rls = async (label, table, query) => {
  if (!present.has(table)) {
    fail(`RLS on ${label}`, "table missing — nothing was verified");
    return;
  }
  const r = await asAnon(query);
  if (r.status === 200 && Array.isArray(r.body) && r.body.length > 0) {
    fail(`RLS on ${label}`, `anon read returned ${r.body.length} row(s)`);
  } else {
    pass(`RLS on ${label}`);
  }
};

await rls("profiles", "profiles", "profiles?select=id,email");
await rls("orders", "orders", "orders?select=id,email");
await rls("drafts", "sites", "sites?select=id,slug&published=eq.false");

/* ---------- 6. storage ---------- */
console.log("");
try {
  const res = await fetch(`${URL_}/storage/v1/bucket/media`, {
    headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}` },
  });
  const b = await res.json();
  if (res.status === 200) {
    pass("storage bucket media", `public=${b.public} limit=${Math.round((b.file_size_limit ?? 0) / 1048576)}MB`);
  } else {
    fail("storage bucket media", b?.message ?? `HTTP ${res.status}`);
  }
} catch (e) {
  fail("storage bucket media", e.message);
}

/* ---------- 7. auth providers ---------- */
try {
  const res = await fetch(`${URL_}/auth/v1/settings`, { headers: { apikey: ANON } });
  const s = await res.json();
  if (s?.external?.email === false) {
    fail("auth email provider", "disabled — turn it on under Authentication -> Providers");
  } else {
    pass("auth email provider", "enabled");
  }
  if (s?.mailer_autoconfirm || s?.autoconfirm) note("email autoconfirm is on (fine for development)");
} catch {
  note("could not read auth settings (not fatal)");
}

/* ---------- 8. transactional email ---------- */
console.log("");
const RESEND = env.RESEND_API_KEY;
if (!RESEND) {
  note("RESEND_API_KEY unset — booking notifications run in log mode");
} else {
  try {
    const res = await fetch("https://api.resend.com/domains", {
      headers: { Authorization: `Bearer ${RESEND}` },
    });
    if (res.status === 401 || res.status === 403) {
      fail("resend api key", "rejected by the provider");
    } else if (!res.ok) {
      fail("resend api key", `provider returned ${res.status}`);
    } else {
      const body = await res.json();
      const domains = Array.isArray(body?.data) ? body.data : [];
      const verified = domains.filter((d) => d.status === "verified");
      pass("resend api key", `${verified.length} verified domain(s)`);

      const from = env.EMAIL_FROM || "";
      const host = (from.match(/@([^>\s]+)/) || [])[1];
      if (!host) {
        fail("EMAIL_FROM", "not set — sends will use resend.dev");
      } else if (host === "resend.dev") {
        note("EMAIL_FROM is resend.dev — delivers only to your own address");
      } else if (verified.some((d) => d.name === host)) {
        pass("EMAIL_FROM domain", host);
      } else {
        fail("EMAIL_FROM domain", `${host} is not verified in Resend`);
      }
    }
  } catch (e) {
    fail("resend api key", e.message);
  }
}

/* Supabase does not expose its SMTP configuration over any public API, so
   this cannot be checked — saying so is better than implying it passed. */
note("Supabase SMTP cannot be verified from here — confirm it by hand");
note("  Authentication -> Emails -> SMTP Settings (see supabase/templates/)");

/* ---------- verdict ---------- */
console.log("");
if (failures) {
  console.log(`  \x1b[31m${failures} check(s) failed.\x1b[0m Fix the above, then run again.\n`);
  process.exit(1);
}
console.log("  \x1b[32mEverything is in place.\x1b[0m\n");
