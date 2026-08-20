/**
 * Seeds the Supabase project with a demo account and a published page.
 *
 *   npm run seed
 *   npm run seed -- --reset     also deletes what a previous seed created
 *
 * Uses the service role, so it can create the auth user directly instead of
 * waiting for a magic link. Never run it against production data you care
 * about — it owns the demo@yourpage.app account and will overwrite it.
 */
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

/* ---------- env ---------- */
async function loadEnv() {
  const file = path.join(process.cwd(), ".env.local");
  if (!existsSync(file)) return {};
  const out = {};
  for (const line of (await readFile(file, "utf8")).split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i === -1) continue;
    out[t.slice(0, i).trim()] = t.slice(i + 1).trim().replace(/^["']|["']$/g, "");
  }
  return out;
}

const env = { ...(await loadEnv()), ...process.env };
const URL_ = env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE = env.SUPABASE_SERVICE_ROLE_KEY;

if (!URL_ || !SERVICE) {
  console.error(
    "\n  Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local\n"
  );
  process.exit(1);
}

const db = createClient(URL_, SERVICE, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const DEMO_EMAIL = "demo@yourpage.app";
const reset = process.argv.includes("--reset");

/* ---------- the demo page document ----------
   The builder's factories are TypeScript, so rather than compile them we
   inline the one document the seed needs. Keep it small: the point is a page
   that proves the renderer works, not a second source of truth. */

/* Mirrors src/lib/art.ts closely enough for the demo page: a deterministic
   abstract cover so the seeded page never renders an empty hero. */
const PALETTES = [
  ["#ff6a00", "#8a5cff", "#0a0a0f"],
  ["#39d7ff", "#8a5cff", "#07070c"],
  ["#ff4d8d", "#ff9d47", "#0c0810"],
  ["#ffbe55", "#ff6a00", "#0d0805"],
];

function cover(seed, w = 900, h = 1200) {
  let n = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    n ^= seed.charCodeAt(i);
    n = Math.imul(n, 16777619);
  }
  n = Math.abs(n);
  const [a, b, ground] = PALETTES[n % PALETTES.length];
  const x1 = 20 + (n % 55);
  const y1 = 12 + ((n >> 3) % 45);
  const x2 = 40 + ((n >> 6) % 55);
  const y2 = 45 + ((n >> 9) % 45);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">` +
    `<defs>` +
    `<radialGradient id="a" cx="${x1}%" cy="${y1}%" r="62%"><stop offset="0" stop-color="${a}" stop-opacity=".95"/><stop offset="1" stop-color="${a}" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="b" cx="${x2}%" cy="${y2}%" r="58%"><stop offset="0" stop-color="${b}" stop-opacity=".85"/><stop offset="1" stop-color="${b}" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="v" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="${ground}" stop-opacity="0"/><stop offset="1" stop-color="${ground}" stop-opacity=".92"/></linearGradient>` +
    `<filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3"/><feColorMatrix type="saturate" values="0"/></filter>` +
    `</defs>` +
    `<rect width="100%" height="100%" fill="${ground}"/>` +
    `<rect width="100%" height="100%" fill="url(#a)"/>` +
    `<rect width="100%" height="100%" fill="url(#b)"/>` +
    `<rect width="100%" height="100%" fill="url(#v)"/>` +
    `<rect width="100%" height="100%" filter="url(#n)" opacity=".14"/>` +
    `</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function demoBlocks() {
  const fx = {
    parallax: 0,
    tilt: 0,
    reveal: "rise",
    revealDistance: 26,
    stagger: 70,
    spotlight: false,
    magnetic: 0,
  };
  const id = (p) => `${p}_${Math.random().toString(36).slice(2, 9)}`;

  return [
    {
      id: id("hero"),
      type: "hero",
      visible: true,
      fx: { ...fx, parallax: 0.22 },
      props: {
        layout: "bottom",
        role: "DJ · Producer",
        name: "NVRA",
        tagline: "Warehouse sets, late rooms and records that move people.",
        cover: cover("nvra-hero"),
        avatar: cover("nvra-portrait", 600, 600),
        meta: ["Praia, CV", "Techno", "Available for bookings"],
        primaryLabel: "Book me",
        primaryHref: "#booking",
        secondaryLabel: "Listen",
        secondaryHref: "#music",
        scrollCue: true,
      },
    },
    {
      id: id("ticker"),
      type: "ticker",
      visible: true,
      fx: { ...fx },
      props: {
        words: ["Live sets", "Residencies", "Festivals", "Studio", "Bookings open"],
        speed: 22,
        tilt: -1.3,
      },
    },
    {
      id: id("events"),
      type: "events",
      visible: true,
      fx: { ...fx },
      props: {
        eyebrow: "Live",
        heading: "Where to find me.",
        items: [
          { day: "14", month: "Sep", title: "Kriol Sessions", place: "Quintal da Música · Praia", href: "#", soldOut: false },
          { day: "27", month: "Sep", title: "Warehouse 07", place: "Mindelo", href: "#", soldOut: false },
          { day: "11", month: "Oct", title: "Atlântico Festival", place: "Santa Maria · Sal", href: "#", soldOut: true },
        ],
      },
    },
    {
      id: id("music"),
      type: "music",
      visible: true,
      fx: { ...fx },
      props: {
        eyebrow: "Listen",
        heading: "Latest set.",
        featuredTitle: "Boiler Room — Praia",
        featuredMeta: "Live set · 74 min",
        featuredArt: cover("nvra-set", 600, 600),
        embedUrl: "",
        tracks: [
          { title: "Night Shift", meta: "Original mix", length: "6:24" },
          { title: "Salt Air", meta: "with Nvra", length: "5:12" },
          { title: "Third Room", meta: "Edit", length: "7:03" },
        ],
      },
    },
    {
      id: id("about"),
      type: "about",
      visible: true,
      fx: { ...fx },
      props: {
        eyebrow: "About",
        heading: "The short version.",
        body: "Ten years behind the decks, from basement rooms to festival stages. The sound sits between deep house and hard groove — built for rooms that stay until the lights come up.",
        facts: [
          { value: "180+", label: "Shows played" },
          { value: "12", label: "Releases" },
          { value: "4", label: "Residencies" },
        ],
      },
    },
    {
      id: id("booking"),
      type: "booking",
      visible: true,
      fx: { ...fx },
      props: {
        heading: "Book the night.",
        sub: "Tell me the date, the room and the budget. Serious enquiries get an answer within 24 hours.",
        askBudget: true,
        askEventType: true,
        whatsapp: "",
        submitLabel: "Send enquiry",
      },
    },
  ];
}

/* ---------- run ---------- */
console.log("\nSeeding", new URL(URL_).host, "\n");

// 1. the demo auth user
const { data: list } = await db.auth.admin.listUsers();
let user = list?.users.find((u) => u.email?.toLowerCase() === DEMO_EMAIL);

if (user && reset) {
  await db.from("sites").delete().eq("owner_id", user.id);
  await db.from("orders").delete().eq("owner_id", user.id);
  console.log("  reset   removed the demo account's pages and orders");
}

if (!user) {
  const { data, error } = await db.auth.admin.createUser({
    email: DEMO_EMAIL,
    email_confirm: true,
    user_metadata: { name: "Demo Artist" },
  });
  if (error) {
    console.error("  failed to create the demo user:", error.message);
    process.exit(1);
  }
  user = data.user;
  console.log("  created auth user", DEMO_EMAIL);
} else {
  console.log("  found   auth user", DEMO_EMAIL);
}

// 2. profile — the trigger created it; lift it to Pro
const renews = new Date();
renews.setMonth(renews.getMonth() + 1);
await db
  .from("profiles")
  .update({
    name: "Demo Artist",
    plan: "pro",
    subscription_status: "active",
    current_period_end: renews.toISOString(),
  })
  .eq("id", user.id);
console.log("  profile on the Pro plan, renewing", renews.toISOString().slice(0, 10));

// 3. the published page
const { data: existing } = await db
  .from("sites")
  .select("id")
  .eq("slug", "nvra")
  .maybeSingle();

let siteId = existing?.id;
if (siteId) {
  console.log("  page    /p/nvra already exists — left untouched");
} else {
  const { data, error } = await db
    .from("sites")
    .insert({
      owner_id: user.id,
      slug: "nvra",
      title: "NVRA",
      template: "afterdark",
      plan: "pro",
      theme: { mode: "dark", accent: "ember", font: "grotesk", width: "narrow", grain: true },
      blocks: demoBlocks(),
      published: true,
      published_at: new Date().toISOString(),
    })
    .select("id")
    .single();
  if (error) {
    console.error("  failed to create the demo page:", error.message);
    process.exit(1);
  }
  siteId = data.id;
  console.log("  created page /p/nvra");
}

// 4. a fortnight of plausible traffic
const rows = [];
for (let i = 13; i >= 0; i--) {
  const d = new Date();
  d.setDate(d.getDate() - i);
  const ramp = 1 + (13 - i) * 0.12;
  rows.push({
    site_id: siteId,
    day: d.toISOString().slice(0, 10),
    views: Math.round((25 + ((i * 37) % 60)) * ramp),
    clicks: Math.round((6 + ((i * 17) % 20)) * ramp),
  });
}
await db.from("page_stats").upsert(rows, { onConflict: "site_id,day" });
console.log("  seeded  14 days of page_stats");

// 5. two booking enquiries
const { count } = await db
  .from("leads")
  .select("id", { count: "exact", head: true })
  .eq("site_id", siteId);

if (count) {
  console.log("  leads   already present — left untouched");
} else {
  await db.from("leads").insert([
    {
      site_id: siteId,
      site_slug: "nvra",
      name: "Kriol Sessions",
      email: "book@kriolsessions.cv",
      event_date: "2026-09-14",
      city: "Praia",
      budget: "€600–900",
      event_type: "Club night",
      message: "Closing set, 02:00–04:00. Can you do a 2h b2b with our resident?",
    },
    {
      site_id: siteId,
      site_slug: "nvra",
      name: "Atlântico Festival",
      email: "talent@atlanticofest.cv",
      event_date: "2026-10-11",
      city: "Santa Maria",
      budget: "€1.500+",
      event_type: "Festival",
      message: "Main stage, Saturday sunset slot. Need a tech rider by August.",
    },
  ]);
  console.log("  created 2 booking enquiries");
}

console.log(`
  Done.

    demo account : ${DEMO_EMAIL}
    demo page    : /p/nvra

  Sign in at /login with that address — the magic link goes to whatever
  inbox it resolves to, so for local work use your own email instead.
`);
